import {
	ANYONE_CAN,
	ANYONE_CAN_DO_ANYTHING,
	definePermissions,
	type Row,
} from "@rocicorp/zero";
import { type Schema, schema } from "./zero-schema.gen";

export { schema, type Schema };

export const permissions = definePermissions<unknown, Schema>(schema, () => {
	user: ANYONE_CAN;
});
