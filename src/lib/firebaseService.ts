import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs,
  query, 
  where, 
  onSnapshot, 
  deleteDoc,
  serverTimestamp,
  orderBy
} from 'firebase/firestore';
import { db, auth, OperationType, handleFirestoreError } from './firebase';
import { Quote, User, UserRole } from '../types';

const QUOTES_COLLECTION = 'quotes';
const USERS_COLLECTION = 'users';
const STORES_COLLECTION = 'stores';

export const firebaseService = {
  // User Profile
  async createUserProfile(user: User) {
    const path = `${USERS_COLLECTION}/${user.id}`;
    try {
      await setDoc(doc(db, USERS_COLLECTION, user.id), {
        ...user,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async getUserProfile(userId: string): Promise<User | null> {
    const path = `${USERS_COLLECTION}/${userId}`;
    try {
      const docSnap = await getDoc(doc(db, USERS_COLLECTION, userId));
      return docSnap.exists() ? docSnap.data() as User : null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
      return null;
    }
  },

  // Quotes
  async saveQuote(quote: Quote) {
    const path = `${QUOTES_COLLECTION}/${quote.id}`;
    console.log(`Saving quote to ${path}...`, quote);
    try {
      const isCreate = !quote.updatedAt;
      const data = {
        ...quote,
        updatedAt: serverTimestamp(),
        createdAt: isCreate ? serverTimestamp() : quote.createdAt
      };
      await setDoc(doc(db, QUOTES_COLLECTION, quote.id), data);
      console.log(`Successfully saved quote ${quote.id}`);
    } catch (error) {
      console.error(`Failed to save quote ${quote.id}:`, error);
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async deleteQuote(quoteId: string) {
    const path = `${QUOTES_COLLECTION}/${quoteId}`;
    try {
      await deleteDoc(doc(db, QUOTES_COLLECTION, quoteId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  // Subscriptions (Real-time)
  subscribeToQuotes(user: User, callback: (quotes: Quote[]) => void) {
    const path = QUOTES_COLLECTION;
    let q;

    if (user.role === UserRole.SALES) {
      // Fetch user's quotes
      console.log(`Subscribing to quotes for salesman: ${user.id}`);
      q = query(
        collection(db, QUOTES_COLLECTION),
        where('salespersonId', '==', user.id)
      );
    } else {
      // Managers see everything
      console.log(`Subscribing to all quotes for role: ${user.role}`);
      q = query(
        collection(db, QUOTES_COLLECTION)
      );
    }

    return onSnapshot(q, (snapshot) => {
      console.log(`Received snapshot with ${snapshot.docs.length} quotes`);
      const quotesData = snapshot.docs.map(doc => {
        const data = doc.data();
        // Convert Timestamps to ISO strings for consistent handling in the app
        let createdAt = data.createdAt;
        let updatedAt = data.updatedAt;

        if (createdAt?.toDate) createdAt = createdAt.toDate().toISOString();
        else if (createdAt instanceof Date) createdAt = createdAt.toISOString();

        if (updatedAt?.toDate) updatedAt = updatedAt.toDate().toISOString();
        else if (updatedAt instanceof Date) updatedAt = updatedAt.toISOString();

        return {
          ...data,
          id: doc.id,
          createdAt,
          updatedAt,
        } as Quote;
      });
      
      // Sort in memory by createdAt descending
      quotesData.sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        if (isNaN(timeA)) return 1;
        if (isNaN(timeB)) return -1;
        return timeB - timeA;
      });
      
      callback(quotesData);
    }, (error) => {
      console.error('Firestore Subscription Error:', error);
      handleFirestoreError(error, OperationType.LIST, path);
    });
  },

  // Stores & Team
  async createStore(name: string, manager: User, customCode?: string) {
    const path = STORES_COLLECTION;
    try {
      const storeRef = doc(collection(db, STORES_COLLECTION));
      const storeId = storeRef.id;
      
      let joinCode = '';
      if (customCode && customCode.trim().length >= 4) {
        joinCode = customCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      } else {
        const nameSlug = name.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').substring(0, 4);
        const randomSuffix = Math.random().toString(36).substring(2, 5).toUpperCase();
        joinCode = `${nameSlug}-${randomSuffix}`;
      }
      
      const storeData = {
        id: storeId,
        name,
        managerId: manager.id,
        managerName: manager.name,
        joinCode,
        createdAt: serverTimestamp()
      };
      
      await setDoc(storeRef, storeData);
      
      // Update manager profile
      await this.createUserProfile({
        ...manager,
        storeId,
        storeName: name
      });
      
      return storeData;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
      throw error;
    }
  },

  async getStoreByJoinCode(joinCode: string) {
    const path = STORES_COLLECTION;
    try {
      const q = query(collection(db, STORES_COLLECTION), where('joinCode', '==', joinCode.toUpperCase()));
      const querySnapshot = await getDocs(q);
      if (querySnapshot.empty) return null;
      return querySnapshot.docs[0].data();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
      return null;
    }
  },

  async joinStore(joinCode: string, user: User) {
    const store = await this.getStoreByJoinCode(joinCode);
    if (!store) throw new Error('Código de convite inválido');

    await this.createUserProfile({
      ...user,
      storeId: store.id,
      storeName: store.name
    });

    return store;
  },

  async leaveStore(userId: string) {
    const path = `${USERS_COLLECTION}/${userId}`;
    try {
      await setDoc(doc(db, USERS_COLLECTION, userId), {
        storeId: null,
        storeName: null,
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  subscribeToTeam(storeId: string, callback: (members: User[]) => void) {
    const path = USERS_COLLECTION;
    const q = query(
      collection(db, USERS_COLLECTION),
      where('storeId', '==', storeId)
    );

    return onSnapshot(q, (snapshot) => {
      const members = snapshot.docs.map(doc => doc.data()) as User[];
      callback(members);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
  },

  subscribeToStore(storeId: string, callback: (store: any) => void) {
    return onSnapshot(doc(db, STORES_COLLECTION, storeId), (snapshot) => {
      if (snapshot.exists()) {
        callback(snapshot.data());
      } else {
        callback(null);
      }
    });
  }
};
