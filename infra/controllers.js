import session from "models/session";
import * as cookie from "cookie";
import user from "models/user.js";
import authorization from "models/authorization.js";

import {
  InternalServerError,
  MethodNotAllowedError,
  ValidationError,
  NotFoundError,
  AlreadyExistsError,
  UnauthorizedError,
  AuthenticationError,
  InvalidSessionError,
  ForbiddenError,
  ServiceError,
} from "infra/errors";

function onNoMatchHandler(request, response) {
  const publicErrorObject = new MethodNotAllowedError();
  response.status(publicErrorObject.statusCode).json(publicErrorObject);
}

function onErrorHandler(error, request, response) {
  // console.error("UNHANDLED ERROR:", error);
  // console.error("ERROR STACK:", error.stack);

  if (error instanceof ValidationError) {
    return response.status(error.statusCode).json(error);
  } else if (error instanceof NotFoundError) {
    return response.status(error.statusCode).json(error);
  } else if (error instanceof AlreadyExistsError) {
    return response.status(error.statusCode).json(error);
  } else if (error instanceof UnauthorizedError) {
    clearSessionCookie(response);
    return response.status(error.statusCode).json(error);
  } else if (error instanceof AuthenticationError) {
    return response.status(error.statusCode).json(error);
  } else if (error instanceof InvalidSessionError) {
    return response.status(error.statusCode).json(error);
  } else if (error instanceof ForbiddenError) {
    return response.status(error.statusCode).json(error);
  } else if (error instanceof ServiceError) {
    return response.status(error.statusCode).json(error);
  }

  const publicErrorObject = new InternalServerError({
    cause: error,
    statusCode: error.statusCode,
  });
  response.status(500).json(publicErrorObject);
}

function setSessionCookie(sessionToken, expiresAt, response) {
  const setCookie = cookie.serialize("session_id", sessionToken, {
    path: "/",
    maxAge: session.getExpiration() / 1000,
    expires: new Date(expiresAt),
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax",
  });

  response.setHeader("Set-Cookie", setCookie);
}

function clearSessionCookie(response) {
  const setCookie = cookie.serialize("session_id", "invalid", {
    path: "/",
    maxAge: -1,
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
  });

  response.setHeader("Set-Cookie", setCookie);
}

async function injectAnonymousOrUser(request, response, next) {
  if (request.cookies?.session_id) {
    await injectAuthenticatedUser(request);
    return next();
  }

  await injectAnonymousUser(request);
  return next();
}

async function injectAuthenticatedUser(request) {
  const sessionToken = request.cookies.session_id;
  const sessionObject = await session.findOneValidByToken(sessionToken);

  if (!sessionObject) {
    throw new UnauthorizedError({
      message: "Invalid session",
      action: "Try to log in again!",
    });
  }

  const userObject = await user.findOneById(sessionObject.user_id);

  request.context = {
    ...request.context,
    user: userObject,
  };

  return userObject;
}

async function injectAnonymousUser(request) {
  const injectAnonymousObject = {
    features: ["read:activation_token", "create:session", "create:user"],
  };

  request.context = {
    ...request.context,
    user: injectAnonymousObject,
  };
}

function canRequestMiddleware(feature) {
  return function (request, response, next) {
    const userTryingToRequest = request.context.user;

    if (authorization.can(userTryingToRequest, feature)) {
      return next();
    }

    throw new ForbiddenError({
      action: `not allowed. feature ${feature} missing.`,
      message: "user not allowed.",
    });
  };
}

const controller = {
  errorHandlers: {
    onNoMatch: onNoMatchHandler,
    onError: onErrorHandler,
  },
  setSessionCookie,
  clearSessionCookie,
  injectAnonymousOrUser,
  canRequestMiddleware,
};

export default controller;
