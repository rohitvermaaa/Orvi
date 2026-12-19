const root = "./node_modules/firebase-tools/lib/";
const auth = require(root + "auth");
const account = auth.getGlobalDefaultAccount();
const project = "orvi-daily-7c42a";
const expected = process.env.ORVI_FIREBASE_ACCOUNT;
if (!account?.user?.email || (expected && account.user.email !== expected))
  throw Error("Check the active Firebase CLI login and ORVI_FIREBASE_ACCOUNT");
auth.setActiveAccount({}, account);
async function status() {
  const client = new (require(root + "apiv2").Client)({
    urlPrefix: "https://cloudbilling.googleapis.com",
    apiVersion: "v1",
  });
  const enabled = (await client.get("projects/" + project + "/billingInfo"))
    .body.billingEnabled;
  console.log("Billing enabled:", enabled);
  if (enabled !== false) throw Error("Requires billing disabled");
  const iam = new (require(root + "apiv2").Client)({
    urlPrefix: "https://cloudresourcemanager.googleapis.com",
    apiVersion: "v1",
  });
  const permissions = [
    "firebase.projects.update",
    "resourcemanager.projects.get",
    "serviceusage.services.enable",
    "serviceusage.services.get",
  ];
  const result = await iam.post("projects/" + project + ":testIamPermissions", {
    permissions,
  });
  console.log(
    "Missing permissions",
    permissions.filter((p) => !result.body.permissions?.includes(p)),
  );
  const app = await require(root + "management/projects").getFirebaseProject(
    project,
  );
  console.log(app.projectId, app.state || "Google Cloud only");
}
status().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
