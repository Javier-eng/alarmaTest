
export interface Alarm {
  id: string;
  time: string; // ISO string or HH:mm
  date: string; // YYYY-MM-DD
  label: string;
  active: boolean;
  createdBy: string;
  createdAt: number;
}

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  groupId: string | null;
  fcmToken?: string;
}

export interface Group {
  id: string;
  name: string;
  members: string[]; // Array of UIDs
  owner: string;
}
