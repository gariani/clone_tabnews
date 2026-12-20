import { Banner } from "@primer/react";
import DefaultLayout from "interface/DefaultLayout";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

export default function ActivateUserPage() {
  const router = useRouter();
  const activationTokenId = router.query.activationTokenId;

  const [activationStatus, setActivationStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("loading");

  useEffect(() => {
    if (!activationTokenId) {
      return;
    }

    sendingActivationRequest();

    async function sendingActivationRequest() {
      try {
        const response = await fetch(
          `/api/v1/activations/${activationTokenId}`,
          {
            method: "PATCH",
          },
        );

        const responseBody = await response.json();

        console.log(responseBody);

        if (response.status === 200) {
          setActivationStatus("success");
          return;
        }
        setErrorMessage(`${responseBody.message} ${responseBody.action}`);
        setActivationStatus("failure");
      } catch (error) {
        setActivationStatus("failure");
        setErrorMessage(
          "The sistem failed to activate the acccount. Try it later!",
        );
      }
    }
  }, [activationTokenId]);

  return (
    <DefaultLayout
      contentWidth="small"
      metadata={{ title: "Check your email!" }}
    >
      {activationStatus === "loading" && (
        <Banner>
          <Banner.Title>Verifying token...</Banner.Title>
        </Banner>
      )}

      {activationStatus === "success" && (
        <Banner variant="success">
          <Banner.Title>Registred with success</Banner.Title>
          <Banner.Description>
            You account has been activated successfuly,{" "}
            <a hred="/login">login</a>.
          </Banner.Description>
        </Banner>
      )}

      {activationStatus === "failure" && (
        <Banner variant="critical">
          <Banner.Title>
            It has not been possible to confirm you registration
          </Banner.Title>
          <Banner.Description>{errorMessage}</Banner.Description>
        </Banner>
      )}
    </DefaultLayout>
  );
}
