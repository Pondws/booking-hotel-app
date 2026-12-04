/** Hands a fetched file to the browser as a download (the request itself carried the admin cookie). */
export function saveFile(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  // Let the click start the download before the URL goes away
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
