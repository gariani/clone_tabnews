import orchestrator from "tests/orchestrator";

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearEmail();
});

describe("infra/email.js", () => {
  test("send", async () => {
    await orchestrator.sendEmail({
      from: "<Daniel> daniel@test.com",
      to: "daniel_received@test.com",
      subject: "testing sending email",
      text: "all stuff here!",
    });
    const lastEmail = await orchestrator.getLastEmail();
    console.log(lastEmail);
    expect(lastEmail.sender).toBe("<Daniel>");
    expect(lastEmail.recipients[0]).toBe("<daniel_received@test.com>");
    expect(lastEmail.subject).toBe("testing sending email");
    expect(lastEmail.text).toBe("all stuff here!\n");
  });
});
