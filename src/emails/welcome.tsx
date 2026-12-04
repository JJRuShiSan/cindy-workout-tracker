import { Body, Button, Container, Head, Heading, Html, Preview, Section, Text } from "react-email";
import { ROUND, TIME_CAP_SECONDS } from "@/lib/cindy";

export interface WelcomeEmailProps {
  displayName: string | null;
  appUrl: string;
}

export default function WelcomeEmail({ displayName, appUrl }: WelcomeEmailProps) {
  const minutes = TIME_CAP_SECONDS / 60;
  return (
    <Html>
      <Head />
      <Preview>Your Cindy counter is ready.</Preview>
      <Body style={{ backgroundColor: "#0a0a0a", fontFamily: "system-ui, sans-serif", color: "#fafafa" }}>
        <Container style={{ maxWidth: 480, margin: "0 auto", padding: "32px 24px" }}>
          <Heading style={{ fontSize: 28, margin: "0 0 16px" }}>
            Welcome{displayName ? `, ${displayName}` : ""}!
          </Heading>
          <Text style={{ fontSize: 16, lineHeight: "24px" }}>
            CindyTracker counts your rounds so you don&apos;t have to. Start the {minutes}-minute
            clock, tap once after every set, and get your score as rounds + reps.
          </Text>
          <Section style={{ margin: "16px 0", padding: 16, backgroundColor: "#171717", borderRadius: 12 }}>
            {ROUND.map((step) => (
              <Text key={step.movement} style={{ margin: "4px 0", fontSize: 16 }}>
                {step.reps} {step.label.toLowerCase()}
              </Text>
            ))}
          </Section>
          <Button
            href={`${appUrl}/start`}
            style={{
              backgroundColor: "#facc15",
              color: "#0a0a0a",
              padding: "14px 24px",
              borderRadius: 12,
              fontWeight: 700,
              fontSize: 16,
            }}
          >
            Start Cindy
          </Button>
        </Container>
      </Body>
    </Html>
  );
}
