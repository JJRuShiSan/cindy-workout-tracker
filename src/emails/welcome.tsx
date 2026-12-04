import { Body, Container, Head, Heading, Html, Text } from "react-email";

export interface WelcomeEmailProps {
  displayName: string | null;
}

/** TODO: design the welcome email. */
export default function WelcomeEmail({ displayName }: WelcomeEmailProps) {
  return (
    <Html>
      <Head />
      <Body>
        <Container>
          <Heading>Welcome{displayName ? `, ${displayName}` : ""}</Heading>
          <Text>TODO</Text>
        </Container>
      </Body>
    </Html>
  );
}
