import { Banner } from "@primer/react";
import DefaultLayout from "interface/DefaultLayout";

export default function ConfirmRegistryPage() {
  return (
    <DefaultLayout
      contentWidth="small"
      metadata={{ title: "Check your email!" }}
    >
      <Banner
        variant="warning"
        title="One more thing!"
        description="Open your email sent by FinTab and click on the activation link!"
      ></Banner>
    </DefaultLayout>
  );
}
