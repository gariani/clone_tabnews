import { createRouter } from "next-connect";
import controller from "infra/controllers.js";
import activation from "models/activations.js";
import { NotFoundError } from "infra/errors.js";

const router = createRouter();

router.use(controller.injectAnonymousOrUser);
router.patch(
  controller.canRequestMiddleware("read:activation_token"),
  patchHandler,
);

export default router.handler(controller.errorHandlers);

async function patchHandler(request, response) {
  const userInputValues = request.query.id;

  const validToken = await activation.findOneByTokenId(userInputValues);
  if (validToken) {
    await activation.activateUserByUserId(validToken.user_id);
    const result = await activation.updateActivateAccount(userInputValues);
    return response.status(200).json(result);
  }

  throw new NotFoundError({
    message:
      "O token de ativação utilizado não foi encontrado no sistema ou expirou.",
    action: "Faça um novo cadastro.",
  });
}
