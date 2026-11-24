function can(userTryingToRequest, feature, resource) {
  let authorized = false;

  if (userTryingToRequest.features.includes(feature)) {
    authorized = true;
  }

  if (feature === "update:user" && resource) {
    authorized = false;

    if (userTryingToRequest.id === resource.id) {
      authorized = true;
    }
  }

  return authorized;
}

const authorization = {
  can,
};

export default authorization;
