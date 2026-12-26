/** Reads the text of a dropped file. Images and audio have none here, so the caller asks the user to describe them. */
export async function readFile(file: File): Promise<string | null> {
  if (/^(image|audio|video)\//.test(file.type)) return null;
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
    const task = pdf.getDocument({ data: await file.arrayBuffer() });
    const doc = await task.promise;
    const pages: string[] = [];
    for (let i = 1; i <= Math.min(doc.numPages, 8); i++) {
      const content = await (await doc.getPage(i)).getTextContent();
      pages.push(content.items.map((x) => ("str" in x ? x.str + (x.hasEOL ? "\n" : "") : "")).join(""));
    }
    await task.destroy();
    return pages.join("\n").trim() || null;
  }
  return (await file.text()).slice(0, 40_000).trim() || null;
}
