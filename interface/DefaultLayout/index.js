import Head from "next/head";
import { PageLayout, Header, Text } from "@primer/react";
import styles from "./index.module.css";

const contentWidthClasses = {
  xsmall: styles.xsmallContent,
  small: styles.smallContent,
};

export default function DefaultLayout({
  children,
  metadata = {},
  contentWidth,
}) {
  const extraContentClassname = contentWidthClasses[contentWidth];

  return (
    <>
      <Head>
        <title>
          {metadata.title ? `${metadata.title} * FinTab` : "FinTab"}
        </title>
        {metadata.description && (
          <meta name="description" content={metadata.description} />
        )}
      </Head>

      <Header>
        <Header.Item full>
          <Header.Link href="/">Fintab</Header.Link>
        </Header.Item>
        <Header.Item>
          <Header.Link href="/">Login</Header.Link>
        </Header.Item>
        <Header.Item>
          <Header.Link href="/">Register</Header.Link>
        </Header.Item>
      </Header>

      <PageLayout>
        {/* <PageLayout.Header></PageLayout.Header> */}
        <PageLayout.Content className={extraContentClassname}>
          {children}
        </PageLayout.Content>
        <PageLayout.Footer divider="line">
          <Text size="small">© {new Date().getFullYear()} Fintab</Text>
        </PageLayout.Footer>
      </PageLayout>
    </>
  );
}
