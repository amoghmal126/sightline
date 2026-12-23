import QRCode from "qrcode";

export interface TicketQrPayload {
  platform: "SIGHTLINE";
  bookingRef: string;
  ticketCode: string;
  eventTitle: string;
  venueName: string;
  seatLabel: string;
  section: string;
  row: string;
  startsAt: string;
}

export function serializeQrPayload(payload: TicketQrPayload): string {
  return JSON.stringify({
    app: payload.platform,
    ref: payload.bookingRef,
    tkt: payload.ticketCode,
    ev: payload.eventTitle,
    ven: payload.venueName,
    sec: payload.section,
    row: payload.row,
    seat: payload.seatLabel,
    at: payload.startsAt,
  });
}

export async function generateTicketQrDataUrl(payload: TicketQrPayload): Promise<string> {
  const text = serializeQrPayload(payload);
  return QRCode.toDataURL(text, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 320,
    color: {
      dark: "#09090B",
      light: "#FFFFFF",
    },
  });
}

export async function generateTicketQrBuffer(payload: TicketQrPayload): Promise<Buffer> {
  const text = serializeQrPayload(payload);
  return QRCode.toBuffer(text, {
    type: "png",
    errorCorrectionLevel: "M",
    margin: 2,
    width: 320,
    color: {
      dark: "#09090B",
      light: "#FFFFFF",
    },
  });
}
