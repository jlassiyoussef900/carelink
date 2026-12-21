const SIDE = 512;

/**
 * The middle of the photo, as a small square JPEG. Drawing it again also leaves
 * out what phones write in a photo, such as the place. Fails for a file the
 * browser can't read as a photo.
 */
export async function squarePhoto(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIDE;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No canvas");
  // Instead of black behind a transparent picture.
  context.fillStyle = "white";
  context.fillRect(0, 0, SIDE, SIDE);
  context.drawImage(
    image,
    (image.width - side) / 2,
    (image.height - side) / 2,
    side,
    side,
    0,
    0,
    SIDE,
    SIDE,
  );
  image.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("No photo"))),
      "image/jpeg",
      0.85,
    ),
  );
}
