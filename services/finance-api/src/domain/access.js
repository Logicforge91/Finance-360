export function isActiveMember(member) {
  return Boolean(member && member.status === "active");
}

export function canViewRecord(member, record) {
  if (!isActiveMember(member)) return false;
  if (record.visibility === "shared") return member.access.viewSharedRecords;
  return record.ownerId === member.id && member.access.manageOwnRecords;
}

export function canMutateRecord(member, record) {
  if (!isActiveMember(member)) return false;
  if (record.visibility === "shared") return member.access.manageSharedRecords;
  return record.ownerId === member.id && member.access.manageOwnRecords;
}
