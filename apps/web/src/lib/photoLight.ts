/** How bright a picked photo is, from 0 to 1. Null when the browser can't open it. */
export async function photoLight(file: File): Promise<number | null> {
  try {
    const bitmap = await createImageBitmap(file, { resizeWidth: 32, resizeHeight: 32 });
    const canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 32;
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.drawImage(bitmap, 0, 0);
    bitmap.close();
    const { data } = context.getImageData(0, 0, 32, 32);
    let total = 0;
    for (let index = 0; index < data.length; index += 4) {
      total += 0.2126 * data[index] + 0.7152 * data[index + 1] + 0.0722 * data[index + 2];
    }
    return total / (data.length / 4) / 255;
  } catch {
    return null;
  }
}
