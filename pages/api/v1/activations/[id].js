import { createRouter } from "next-connect";
import controller from "infra/controllers.js";
import activation from "models/activations.js";
import { NotFoundError } from "infra/errors.js";
import authorization from "models/authorization";

const router = createRouter();

router.use(controller.injectAnonymousOrUser);
router.patch(
  controller.canRequestMiddleware("read:activation_token"),
  patchHandler,
);

export default router.handler(controller.errorHandlers);

async function patchHandler(request, response) {
  const userInputValues = request.query.id;
  const userTryingToPatch = request.context.user;

  const validToken = await activation.findOneByTokenId(userInputValues);
  if (!validToken) {
    throw new NotFoundError({
      message:
        "O token de ativação utilizado não foi encontrado no sistema ou expirou.",
      action: "Faça um novo cadastro.",
    });
  }

  await activation.activateUserByUserId(validToken.user_id);

  const result = await activation.updateActivateAccount(userInputValues);

  // const usedActivationToken = await activation.markTokenAsUsed(userInputValues);

  const secureOutputValues = authorization.filterOutput(
    userTryingToPatch,
    "read:activation_token",
    userInputValues,
  );

  return response.status(200).json(secureOutputValues);
}
