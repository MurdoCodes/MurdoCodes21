"use client";

// Served from public/ (copied there by scripts/copy-pdf-worker.mjs on install).
const WORKER_SRC = "/pdf.worker.min.mjs";

/**
 * Render the first page of a PDF to a WebP image in the browser, so PDF
 * certificates (as Coursera issues them) can be uploaded as images.
 */
export async function pdfToImage(file: File, width = 1600): Promise<File> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = WORKER_SRC;

  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  try {
    const page = await pdf.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: width / base.width });

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser cannot draw the PDF.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: context, viewport }).promise;

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
    if (!blob) throw new Error("Could not convert the PDF to an image.");
    const type = blob.type || "image/png";
    const ext = type === "image/webp" ? "webp" : "png";
    return new File([blob], file.name.replace(/\.pdf$/i, `.${ext}`), { type });
  } finally {
    await pdf.destroy();
  }
}

/** First-page text of a PDF, used to prefill the title, date and verify link. */
export async function pdfText(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = WORKER_SRC;
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  try {
    const page = await pdf.getPage(1);
    const content = await page.getTextContent();
    return content.items.map((item) => ("str" in item ? item.str : "")).join("\n");
  } finally {
    await pdf.destroy();
  }
}
