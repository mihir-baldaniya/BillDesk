// Create PDF File
export function createInvoiceFile(pdf, invoiceNumber) {
  return new File([pdf], `${invoiceNumber}.pdf`, {
    type: "application/pdf",
  });
}

// Check Native File Sharing Support
export function canShareInvoice(file) {
  if (!navigator.share) return false;
  if (!navigator.canShare) return false;

  return navigator.canShare({
    files: [file],
  });
}

// Share Invoice PDF
export async function shareInvoiceFile(file) {
  await navigator.share({
    files: [file],
    title: "Invoice",
    text: "Please find your invoice attached.",
  });
}

// Download Invoice PDF
export function downloadInvoiceFile(file) {
  const url = URL.createObjectURL(file);

  const link = document.createElement("a");

  link.href = url;
  link.download = file.name;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Open Customer WhatsApp Chat
export function openCustomerWhatsApp(phone) {
  const number = String(phone ?? "").replace(/\D/g, "");

  // Require Phone Number With Country Code
  if (!/^[1-9]\d{7,14}$/.test(number)) {
    throw new Error("Enter a valid international phone number");
  }

  const message = encodeURIComponent(
    "Hello, please find your invoice attached.",
  );

  const url = `https://wa.me/${number}?text=${message}`;

  window.open(url, "_blank", "noopener,noreferrer");
}