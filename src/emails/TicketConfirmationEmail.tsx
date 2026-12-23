import * as React from "react";
import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";

export interface EmailTicketItem {
  ticketCode: string;
  section: string;
  row: string;
  seatLabel: string;
  tierLabel: string;
  priceFormatted: string;
  qrSrc: string;
  capacity: number;
}

export interface TicketConfirmationEmailProps {
  customerName: string;
  bookingRef: string;
  eventTitle: string;
  eventSubtitle: string;
  venueName: string;
  venueAddress: string;
  venueCity: string;
  eventDate: string;
  eventTime: string;
  doorsTime: string | null;
  accentColor: string;
  isDining: boolean;
  totalFormatted: string;
  paymentProvider: string;
  ticketsUrl: string;
  tickets: EmailTicketItem[];
}

export function TicketConfirmationEmail({
  customerName,
  bookingRef,
  eventTitle,
  eventSubtitle,
  venueName,
  venueAddress,
  venueCity,
  eventDate,
  eventTime,
  doorsTime,
  accentColor = "#A855F7",
  isDining,
  totalFormatted,
  paymentProvider,
  ticketsUrl,
  tickets,
}: TicketConfirmationEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>
        Your Sightline Pass for {eventTitle} · Ref {bookingRef}
      </Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          {/* Top Brand Ribbon */}
          <Section style={styles.header}>
            <Row>
              <Column>
                <Text style={styles.brandMark}>SIGHTLINE</Text>
                <Text style={styles.brandSub}>SPATIAL 3D TICKETING</Text>
              </Column>
              <Column align="right">
                <Text style={styles.refPill}>{bookingRef}</Text>
              </Column>
            </Row>
          </Section>

          {/* Main Movie-Ticket Card */}
          <Section
            style={{
              ...styles.ticketShell,
              borderTop: `4px solid ${accentColor}`,
            }}
          >
            <Text style={styles.confirmedBadge}>CONFIRMED PASS · ADMIT {tickets.length}</Text>
            <Heading style={styles.eventTitle}>{eventTitle}</Heading>
            <Text style={styles.eventSubtitle}>{eventSubtitle}</Text>

            <Text style={styles.greeting}>
              Hi {customerName}, your {isDining ? "table reservation" : "seats"} are locked
              and confirmed. Present the QR {tickets.length === 1 ? "code" : "codes"} below
              at the venue entrance for instant scan-in.
            </Text>

            {/* Event Metadata Grid */}
            <Section style={styles.metaBox}>
              <Row>
                <Column style={styles.metaCol}>
                  <Text style={styles.metaLabel}>DATE &amp; TIME</Text>
                  <Text style={styles.metaValue}>{eventDate}</Text>
                  <Text style={styles.metaSub}>
                    {eventTime}
                    {doorsTime ? ` · Doors ${doorsTime}` : ""}
                  </Text>
                </Column>
                <Column style={styles.metaCol}>
                  <Text style={styles.metaLabel}>VENUE</Text>
                  <Text style={styles.metaValue}>{venueName}</Text>
                  <Text style={styles.metaSub}>
                    {venueAddress}, {venueCity}
                  </Text>
                </Column>
              </Row>
            </Section>

            {/* Perforated Tear Line */}
            <Hr style={styles.perforation} />

            {/* Individual QR Ticket Stubs */}
            {tickets.map((ticket, index) => (
              <Section
                key={ticket.ticketCode}
                style={{
                  ...styles.stubCard,
                  marginTop: index === 0 ? "16px" : "12px",
                }}
              >
                <Row>
                  <Column style={{ verticalAlign: "middle", width: "64%" }}>
                    <Text style={styles.stubTier}>{ticket.tierLabel.toUpperCase()}</Text>
                    <Text style={styles.stubSection}>{ticket.section}</Text>
                    <Text style={styles.stubSeat}>
                      {isDining
                        ? `${ticket.seatLabel} · Up to ${ticket.capacity} Guests`
                        : `Row ${ticket.row} · Seat ${ticket.seatLabel}`}
                    </Text>
                    <Text style={styles.stubCode}>CODE: {ticket.ticketCode}</Text>
                    <Text style={styles.stubPrice}>{ticket.priceFormatted}</Text>
                  </Column>
                  <Column align="right" style={{ verticalAlign: "middle", width: "36%" }}>
                    <div style={styles.qrFrame}>
                      <Img
                        src={ticket.qrSrc}
                        alt={`QR Code for ${ticket.seatLabel}`}
                        width="112"
                        height="112"
                        style={styles.qrImage}
                      />
                    </div>
                  </Column>
                </Row>
              </Section>
            ))}

            <Hr style={styles.divider} />

            {/* Order Total & Interactive 3D Pass CTA */}
            <Row style={{ marginTop: "12px" }}>
              <Column>
                <Text style={styles.totalLabel}>TOTAL PAID ({paymentProvider})</Text>
                <Text style={styles.totalValue}>{totalFormatted}</Text>
              </Column>
              <Column align="right" style={{ verticalAlign: "middle" }}>
                <Button href={ticketsUrl} style={styles.ctaButton}>
                  View 3D Collectible Stub
                </Button>
              </Column>
            </Row>
          </Section>

          {/* Footer */}
          <Section style={styles.footer}>
            <Text style={styles.footerText}>
              Sightline Spatial Venues · Booking Ref {bookingRef}
            </Text>
            <Text style={styles.footerMuted}>
              Need to print your pass? Open your 3D Collectible Ticket Stub online for a
              high-resolution printable pass.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const styles: Record<string, React.CSSProperties> = {
  body: {
    backgroundColor: "#09090B",
    color: "#F4F4F5",
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    margin: 0,
    padding: "32px 12px",
  },
  container: {
    maxWidth: "580px",
    margin: "0 auto",
  },
  header: {
    padding: "0 4px 16px 4px",
  },
  brandMark: {
    color: "#FFFFFF",
    fontSize: "16px",
    fontWeight: 700,
    letterSpacing: "4px",
    margin: 0,
  },
  brandSub: {
    color: "#71717A",
    fontSize: "10px",
    letterSpacing: "2px",
    margin: "2px 0 0 0",
  },
  refPill: {
    display: "inline-block",
    backgroundColor: "#18181F",
    border: "1px solid #27272A",
    borderRadius: "999px",
    color: "#38BDF8",
    fontFamily: "monospace",
    fontSize: "12px",
    fontWeight: 700,
    padding: "6px 12px",
    margin: 0,
  },
  ticketShell: {
    backgroundColor: "#111116",
    border: "1px solid #27272A",
    borderRadius: "20px",
    padding: "28px 24px",
  },
  confirmedBadge: {
    color: "#34D399",
    fontFamily: "monospace",
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "1.8px",
    margin: "0 0 8px 0",
  },
  eventTitle: {
    color: "#FFFFFF",
    fontSize: "26px",
    fontWeight: 700,
    lineHeight: "1.2",
    margin: "0 0 6px 0",
  },
  eventSubtitle: {
    color: "#A1A1AA",
    fontSize: "14px",
    margin: "0 0 18px 0",
  },
  greeting: {
    color: "#D4D4D8",
    fontSize: "13px",
    lineHeight: "1.6",
    margin: "0 0 20px 0",
  },
  metaBox: {
    backgroundColor: "#18181F",
    border: "1px solid #27272A",
    borderRadius: "14px",
    padding: "16px",
  },
  metaCol: {
    verticalAlign: "top",
    width: "50%",
    paddingRight: "8px",
  },
  metaLabel: {
    color: "#71717A",
    fontFamily: "monospace",
    fontSize: "10px",
    letterSpacing: "1.5px",
    margin: "0 0 4px 0",
  },
  metaValue: {
    color: "#FFFFFF",
    fontSize: "14px",
    fontWeight: 600,
    margin: "0 0 2px 0",
  },
  metaSub: {
    color: "#A1A1AA",
    fontSize: "12px",
    lineHeight: "1.4",
    margin: 0,
  },
  perforation: {
    border: "none",
    borderTop: "2px dashed #2E2E3A",
    margin: "24px 0 8px 0",
  },
  stubCard: {
    backgroundColor: "#0B0B10",
    border: "1px solid #27272A",
    borderRadius: "14px",
    padding: "16px",
  },
  stubTier: {
    color: "#C084FC",
    fontFamily: "monospace",
    fontSize: "10px",
    fontWeight: 700,
    letterSpacing: "1.4px",
    margin: "0 0 4px 0",
  },
  stubSection: {
    color: "#FFFFFF",
    fontSize: "16px",
    fontWeight: 700,
    margin: "0 0 2px 0",
  },
  stubSeat: {
    color: "#E4E4E7",
    fontSize: "13px",
    margin: "0 0 8px 0",
  },
  stubCode: {
    color: "#38BDF8",
    fontFamily: "monospace",
    fontSize: "11px",
    margin: "0 0 4px 0",
  },
  stubPrice: {
    color: "#A1A1AA",
    fontFamily: "monospace",
    fontSize: "12px",
    margin: 0,
  },
  qrFrame: {
    display: "inline-block",
    backgroundColor: "#FFFFFF",
    borderRadius: "10px",
    padding: "6px",
  },
  qrImage: {
    display: "block",
    borderRadius: "6px",
  },
  divider: {
    border: "none",
    borderTop: "1px solid #27272A",
    margin: "22px 0 12px 0",
  },
  totalLabel: {
    color: "#71717A",
    fontFamily: "monospace",
    fontSize: "10px",
    letterSpacing: "1.4px",
    margin: "0 0 2px 0",
  },
  totalValue: {
    color: "#FFFFFF",
    fontSize: "20px",
    fontWeight: 700,
    margin: 0,
  },
  ctaButton: {
    backgroundColor: "#38BDF8",
    borderRadius: "10px",
    color: "#09090B",
    fontSize: "13px",
    fontWeight: 700,
    padding: "12px 18px",
    textDecoration: "none",
  },
  footer: {
    padding: "20px 8px 0 8px",
    textAlign: "center",
  },
  footerText: {
    color: "#71717A",
    fontFamily: "monospace",
    fontSize: "11px",
    margin: "0 0 6px 0",
  },
  footerMuted: {
    color: "#52525B",
    fontSize: "11px",
    lineHeight: "1.5",
    margin: 0,
  },
};

export default TicketConfirmationEmail;
