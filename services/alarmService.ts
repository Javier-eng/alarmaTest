
import { 
  collection, 
  addDoc, 
  query, 
  where, 
  onSnapshot, 
  deleteDoc, 
  doc, 
  updateDoc,
  setDoc,
  getDoc,
  orderBy
} from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { Alarm, UserProfile } from '../types';

export const createOrUpdateUser = async (user: any) => {
  const userRef = doc(db, 'users', user.uid);
  const userSnap = await getDoc(userRef);
  
  if (!userSnap.exists()) {
    const newUser: UserProfile = {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
      groupId: null
    };
    await setDoc(userRef, newUser);
    return newUser;
  }
  return userSnap.data() as UserProfile;
};

export const joinGroup = async (userId: string, groupId: string) => {
  await updateDoc(doc(db, 'users', userId), { groupId });
};

export const subscribeToGroupAlarms = (groupId: string, callback: (alarms: Alarm[]) => void) => {
  const q = query(
    collection(db, 'groups', groupId, 'alarms'),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (snapshot) => {
    const alarms = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Alarm));
    callback(alarms);
  });
};

export const addAlarmToGroup = async (groupId: string, alarm: Omit<Alarm, 'id'>) => {
  await addDoc(collection(db, 'groups', groupId, 'alarms'), alarm);
};

export const toggleAlarm = async (groupId: string, alarmId: string, active: boolean) => {
  const alarmRef = doc(db, 'groups', groupId, 'alarms', alarmId);
  await updateDoc(alarmRef, { active });
};

export const deleteAlarm = async (groupId: string, alarmId: string) => {
  await deleteDoc(doc(db, 'groups', groupId, 'alarms', alarmId));
};
