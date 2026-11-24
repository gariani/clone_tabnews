import { createRouter } from "next-connect";
import controller from "infra/controllers.js";
import user from "models/user.js";
import activation from "models/activations";

const router = createRouter();

router.use(controller.injectAnonymousOrUser);
router.post(controller.canRequestMiddleware("create:user"), postHandler);

export default router.handler(controller.errorHandlers);

async function postHandler(request, response) {
  const userInputValues = request.body;

  const newUser = await user.create(userInputValues);

  const activationToken = await activation.create(newUser.id);
  await activation.sendEmailActivator(newUser, activationToken);

  return response.status(201).json(newUser);
}
