export function defaultAccessForRole(role) {
  if (role === "Admin") return { viewSharedRecords: true, manageSharedRecords: true, viewReports: true, manageOwnRecords: true };
  if (role === "Member") return { viewSharedRecords: true, manageSharedRecords: false, viewReports: true, manageOwnRecords: true };
  return { viewSharedRecords: true, manageSharedRecords: false, viewReports: true, manageOwnRecords: false };
}
