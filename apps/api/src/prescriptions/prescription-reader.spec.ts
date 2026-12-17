import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Logger, ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { PrescriptionReader } from './prescription-reader.js';

/** A stand-in for the Anthropic API, so that the tests are free and offline. */
describe('PrescriptionReader', () => {
  let server: Server;
  let status: number;
  let answer: string;
  let stopReason: string;
  let sent: { model: string; messages: { content: unknown[] }[] } | undefined;

  beforeAll(async () => {
    Logger.overrideLogger(false);
    server = createServer((req, res) => {
      let body = '';
      req.on('data', (chunk: Buffer) => (body += chunk.toString()));
      req.on('end', () => {
        sent = JSON.parse(body);
        res.writeHead(status, {
          'content-type': 'application/json',
          'retry-after-ms': '1',
        });
        res.end(
          JSON.stringify({
            id: 'msg_1',
            type: 'message',
            role: 'assistant',
            model: 'test',
            content: answer ? [{ type: 'text', text: answer }] : [],
            stop_reason: stopReason,
            usage: { input_tokens: 1, output_tokens: 1 },
          }),
        );
      });
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    const { port } = server.address() as AddressInfo;
    vi.stubEnv('ANTHROPIC_BASE_URL', `http://127.0.0.1:${port}`);
  });
  afterAll(() => {
    vi.unstubAllEnvs();
    Logger.overrideLogger(undefined!);
    server.close();
  });
  beforeEach(() => {
    status = 200;
    answer = '{"medicines":[]}';
    stopReason = 'end_turn';
    sent = undefined;
  });

  const read = (key?: string) =>
    new PrescriptionReader({ get: () => key } as unknown as ConfigService).read(
      Buffer.from('photo'),
      'image/png',
    );

  it('sends the photo and gives the medicines back', async () => {
    const medicines = [{ name: 'Amoxidemo', dosage: '1 g', certain: true }];
    answer = JSON.stringify({ medicines });
    expect(await read('key')).toEqual(medicines);
    expect(sent?.messages[0]?.content[0]).toEqual({
      type: 'image',
      source: {
        type: 'base64',
        media_type: 'image/png',
        data: Buffer.from('photo').toString('base64'),
      },
    });
  });

  it('never calls a medicine certain without a dosage', async () => {
    answer = JSON.stringify({
      medicines: [
        { name: ' Amoxidemo ', dosage: ' ', certain: true },
        { name: ' ', dosage: '1 g', certain: true },
      ],
    });
    expect(await read('key')).toEqual([
      { name: 'Amoxidemo', dosage: '', certain: false },
    ]);
  });

  it('asks nobody without a key', async () => {
    await expect(read()).rejects.toThrow(ServiceUnavailableException);
    expect(sent).toBeUndefined();
  });

  it.each([
    ['the key is refused', 401, '', 'end_turn'],
    ['the service is down', 500, '', 'end_turn'],
    ['the answer is cut', 200, '{"medicines":[{"na', 'max_tokens'],
    ['the AI refuses', 200, '', 'refusal'],
  ])('answers 503 when %s', async (_, code, text, reason) => {
    status = code;
    answer = text;
    stopReason = reason;
    await expect(read('key')).rejects.toThrow(ServiceUnavailableException);
  });
});
