import { createRouter } from "next-connect";
import { ForbiddenError, NotFoundError } from "infra/errors.js";
import controller from "infra/controllers.js";
import authorization from "models/authorization.js";
import user from "models/user.js";

const router = createRouter();

router.use(controller.injectAnonymousOrUser);
router.get(getHandler);
router.patch(controller.canRequestMiddleware("update:user"), patchHandler);

export default router.handler(controller.errorHandlers);

async function getHandler(request, response) {
  const userTryingToGet = request.context.user;
  const userInputValues = request.query.username;
  const userFound = await user.findOneByUsername(userInputValues);

  if (!userFound) {
    throw new NotFoundError({
      message: "Username not found",
      action: "Try another one",
    });
  }

  const secureOutputValues = authorization.filterOutput(
    userTryingToGet,
    "read:user",
    userFound,
  );

  return response.status(200).json(secureOutputValues);
}

async function patchHandler(request, response) {
  const username = request.query.username;
  const userFound = await user.findOneByUsername(username);
  const userTryingToPatch = request.context.user;

  if (!userFound) {
    throw new NotFoundError({
      message: "Username not found",
      action: "Try another one",
    });
  }

  const userInputValues = request.body;

  const targetUser = await user.findOneByUsername(username);
  if (!authorization.can(userTryingToPatch, "update:user", targetUser)) {
    throw new ForbiddenError({
      message: "This user does not have permission to update another user.",
      action: "Check the user features and credentials.",
    });
  }

  if ("username" in userInputValues) {
    userFound.username = userInputValues.username;
    await user.validateField("username", userInputValues.username);
  }

  if ("email" in userInputValues) {
    userFound.email = userInputValues.email;
    await user.validateField("email", userInputValues.email);
  }

  if ("password" in userInputValues) {
    userFound.password = await user.hashPassword(userInputValues);
  }

  const updatedUser = await user.update(userFound);

  const secureOutputValues = authorization.filterOutput(
    userTryingToPatch,
    "read:user",
    updatedUser,
  );

  if (updatedUser) return response.status(200).json(secureOutputValues);
}
