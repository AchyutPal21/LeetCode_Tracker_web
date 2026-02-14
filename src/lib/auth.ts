import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { MongoClient } from "mongodb";
import { generateSecretCode } from "./utils/secret-code";

const client = new MongoClient(process.env.MONGODB_URI!);
const db = client.db();

export const auth = betterAuth({
  database: mongodbAdapter(db, { client }),
  emailAndPassword: {
    enabled: true,
  },
  user: {
    additionalFields: {
      leetcodeHandle: {
        type: "string",
        required: true,
        input: true,
      },
      secretCode: {
        type: "string",
        required: false,
        defaultValue: "",
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          return {
            data: {
              ...user,
              secretCode: generateSecretCode(),
            },
          };
        },
      },
    },
  },
});

export type Session = typeof auth.$Infer.Session;
