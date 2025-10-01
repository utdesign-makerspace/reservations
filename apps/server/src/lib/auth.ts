import { type BetterAuthOptions, betterAuth, type User } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin, organization } from "better-auth/plugins";
import { credentials } from "better-auth-credentials-plugin";
import { authenticate } from "ldap-authentication";
import { z } from "zod";
import { db } from "../db";
import * as schema from "../db/schema/auth";

const ldapEnvSchema = z.object({
	LDAP_URL: z.url(),
	LDAP_BIND_DN: z.string().min(1),
	LDAP_BIND_PASSWORD: z.string().min(1),
	LDAP_SEARCH_BASE: z.string().min(1),
	LDAP_SEARCH_FILTER: z.string().min(1),
	LDAP_SEARCH_FIELDS: z.array(z.string().min(1)).min(1),
	LDAP_SEARCH_ATTR: z.string().min(1),
});

const ldapEnv = ldapEnvSchema.safeParse({
	LDAP_URL: process.env.LDAP_URL,
	LDAP_BIND_DN: process.env.LDAP_BIND_DN,
	LDAP_BIND_PASSWORD: process.env.LDAP_BIND_PASSWORD,
	LDAP_SEARCH_BASE: process.env.LDAP_SEARCH_BASE,
	LDAP_SEARCH_FILTER: process.env.LDAP_SEARCH_FILTER,
	LDAP_SEARCH_FIELDS: process.env.LDAP_SEARCH_FIELDS?.split(","),
	LDAP_SEARCH_ATTR: process.env.LDAP_SEARCH_ATTR,
});

const USE_LDAP = ldapEnv.success;

// TODO: proper logging setup - use whatever attend uses
// TODO: set up frontend
if (!ldapEnv.success) {
	console.log("Not using LDAP since environment variables are not set");
} else {
	console.log("LDAP is enabled!");
}

const plugins: BetterAuthOptions["plugins"] = [admin(), organization()];

if (USE_LDAP) {
	// TODO: test this to ensure it works
	// TODO: sync whether user is a system admin or not based on LDAP group membership - there is a officer LDAP group that exists
	// NOTE: lifted from https://github.com/erickweil/better-auth-credentials-plugin?tab=readme-ov-file#ldap-authentication-example
	plugins.push(
		credentials({
			// User type to use, this will be used to type the user in the callback
			// This way the zod schema will infer correctly, otherwise you would have to pass both generic types explicitly
			UserType: {} as User & {
				ldap_dn: string;
				description: string;
				groups: string[];
			},
			// Sucessful authenticated users will have a 'ldap' Account linked to them, no matter if they previously exists or not
			autoSignUp: true,
			linkAccountIfExisting: true,
			inputSchema: z.object({
				credential: z.string().min(1),
				password: z.string().min(1),
			}),
			async callback(_, parsed) {
				const secure = ldapEnv.data.LDAP_URL.startsWith("ldaps://");
				const ldapResult = await authenticate({
					// LDAP client connection options
					ldapOpts: {
						url: ldapEnv.data.LDAP_URL,
						connectTimeout: 5000,
						strictDN: true,
						...(secure ? { tlsOptions: { minVersion: "TLSv1.2" } } : {}),
					},
					adminDn: ldapEnv.data.LDAP_BIND_DN,
					adminPassword: ldapEnv.data.LDAP_BIND_PASSWORD,
					userSearchBase: ldapEnv.data.LDAP_BIND_DN,
					usernameAttribute: ldapEnv.data.LDAP_SEARCH_ATTR,
					attributes: ["displayName", "uid", "mail", "cn"],
					username: parsed.credential,
					userPassword: parsed.password,
				});
				const uid = ldapResult[ldapEnv.data.LDAP_SEARCH_ATTR];

				return {
					// Required to return email to identify the user, as the inputSchema does not have it
					email:
						(Array.isArray(ldapResult.mail)
							? ldapResult.mail[0]
							: ldapResult.mail) || `${uid}@local`,

					// Atributes that will be saved in the user, regardless if is sign-in or sign-up
					ldap_dn: ldapResult.dn,
					name: ldapResult.displayName || uid,
					description: ldapResult.description || "",
					groups:
						ldapResult.objectClass && Array.isArray(ldapResult.objectClass)
							? ldapResult.objectClass
							: [],
				};
			},
			providerId: "utdms-ldap",
		}),
	);
}

export const auth = betterAuth<BetterAuthOptions>({
	database: drizzleAdapter(db, {
		provider: "pg",

		schema: schema,
	}),
	trustedOrigins: [process.env.CORS_ORIGIN || ""],
	emailAndPassword: {
		enabled: !USE_LDAP,
	},
	advanced: {
		defaultCookieAttributes: {
			sameSite: "none",
			secure: true,
			httpOnly: true,
		},
	},
	plugins,
});
