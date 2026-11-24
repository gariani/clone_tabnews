import { createRouter } from "next-connect";
import controller from "infra/controllers.js";
import authentication from "models/authentication.js";
import session from "models/session.js";
import authorization from "models/authorization.js";
import { ForbiddenError } from "infra/errors.js";

const router = createRouter();

router.use(controller.injectAnonymousOrUser);
router.post(controller.canRequestMiddleware("create:session"), postHandler);
router.delete(deleteHandler);

export default router.handler(controller.errorHandlers);

async function postHandler(request, response) {
  const userInputValues = request.body;

  const authenticatedUser = await authentication.getAuthenticateUser(
    userInputValues.email,
    userInputValues.password,
  );

  if (!authorization.can(authenticatedUser, "create:session")) {
    throw new ForbiddenError({
      message: "You don't have access to this.",
      action: "If you think that's a mistake, please contact support!",
    });
  }

  const newSession = await session.create(authenticatedUser.id);

  controller.setSessionCookie(
    newSession.token,
    newSession.expires_at,
    response,
  );

  return response.status(201).json(newSession);
}

async function deleteHandler(request, response) {
  const sessionToken = request.cookies.session_id;

  const sessionObject = await session.findOneValidByToken(sessionToken);

  if (!sessionObject) {
    return response.status(401).json({});
  }

  const expiredSession = await session.expireSessionById(sessionObject.id);

  controller.clearSessionCookie(response);

  return response.status(200).json(expiredSession);
}
