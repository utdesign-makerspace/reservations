import { definePermissions, type PermissionsConfig } from "@rocicorp/zero";
import { type Schema, schema } from "./zero-schema.gen";

export { schema, type Schema };

type AuthData = unknown;

export const permissions = definePermissions<AuthData, Schema>(schema, () => {
	return {} satisfies PermissionsConfig<AuthData, Schema>;
});
