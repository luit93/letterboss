import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  query,
  orderBy,
  Timestamp,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from './firebase';
import { Letter, Response, LetterFilter } from '../types';

export async function createLetter(letter: Omit<Letter, 'id'>, userId: string): Promise<string> {
  const letterData = {
    ...letter,
    userId,
    dateSent: letter.dateSent ? Timestamp.fromDate(new Date(letter.dateSent)) : Timestamp.now(),
    expectedResponseDate: letter.expectedResponseDate
      ? Timestamp.fromDate(new Date(letter.expectedResponseDate))
      : null,
    expectedActionDate: letter.expectedActionDate
      ? Timestamp.fromDate(new Date(letter.expectedActionDate))
      : null,
    expectedResolutionDate: letter.expectedResolutionDate
      ? Timestamp.fromDate(new Date(letter.expectedResolutionDate))
      : null,
    resolutionDate: letter.resolutionDate ? Timestamp.fromDate(new Date(letter.resolutionDate)) : null,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  };

  const docRef = await addDoc(collection(db, 'letters'), letterData);
  return docRef.id;
}

export async function updateLetter(
  letterId: string,
  updates: Partial<Letter>
): Promise<void> {
  const updateData: any = {
    ...updates,
    updatedAt: Timestamp.now(),
  };

  // Convert date fields to Timestamps
  if (updates.dateSent) updateData.dateSent = Timestamp.fromDate(new Date(updates.dateSent));
  if (updates.expectedResponseDate)
    updateData.expectedResponseDate = updates.expectedResponseDate
      ? Timestamp.fromDate(new Date(updates.expectedResponseDate))
      : null;
  if (updates.expectedActionDate)
    updateData.expectedActionDate = updates.expectedActionDate
      ? Timestamp.fromDate(new Date(updates.expectedActionDate))
      : null;
  if (updates.expectedResolutionDate)
    updateData.expectedResolutionDate = updates.expectedResolutionDate
      ? Timestamp.fromDate(new Date(updates.expectedResolutionDate))
      : null;
  if (updates.resolutionDate)
    updateData.resolutionDate = updates.resolutionDate
      ? Timestamp.fromDate(new Date(updates.resolutionDate))
      : null;

  await updateDoc(doc(db, 'letters', letterId), updateData);
}

export async function deleteLetter(letterId: string): Promise<void> {
  // Get letter to delete attachments
  const letterDoc = await getDoc(doc(db, 'letters', letterId));
  if (letterDoc.exists()) {
    const letter = letterDoc.data() as Letter;
    // Delete attachments from storage
    for (const attachment of letter.attachments || []) {
      try {
        await deleteObject(ref(storage, attachment.storagePath));
      } catch (error) {
        console.error('Error deleting attachment:', error);
      }
    }
  }
  await deleteDoc(doc(db, 'letters', letterId));
}

export async function getLetter(letterId: string): Promise<Letter | null> {
  const docSnap = await getDoc(doc(db, 'letters', letterId));
  if (!docSnap.exists()) return null;

  const data = docSnap.data();
  return {
    id: docSnap.id,
    ...data,
    dateSent: data.dateSent?.toDate() || new Date(),
    expectedResponseDate: data.expectedResponseDate?.toDate() || null,
    expectedActionDate: data.expectedActionDate?.toDate() || null,
    expectedResolutionDate: data.expectedResolutionDate?.toDate() || null,
    resolutionDate: data.resolutionDate?.toDate() || null,
    createdAt: data.createdAt?.toDate() || new Date(),
    updatedAt: data.updatedAt?.toDate() || new Date(),
  } as Letter;
}

export async function getLetters(
  _userId: string, // Not used in query - all users see all letters
  filters: LetterFilter = {}
): Promise<Letter[]> {
  // Fetch all letters (shared across all authenticated users) and filter client-side
  // This works well for ~1000 letters/year
  try {
    // Try with orderBy first, fallback to simple query if it fails
    let querySnapshot;
    try {
      const q = query(
        collection(db, 'letters'),
        orderBy('dateSent', 'desc')
      );
      querySnapshot = await getDocs(q);
      console.log('Firestore query with orderBy returned', querySnapshot.size, 'documents');
    } catch (orderByError: any) {
      console.warn('orderBy query failed, trying without orderBy:', orderByError);
      // Fallback: get all letters without orderBy
      querySnapshot = await getDocs(collection(db, 'letters'));
      console.log('Firestore query without orderBy returned', querySnapshot.size, 'documents');
    }
    
    const letters: Letter[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      console.log('Processing letter:', doc.id, 'dateSent:', data.dateSent);
      letters.push({
        id: doc.id,
        ...data,
        dateSent: data.dateSent?.toDate() || new Date(),
        expectedResponseDate: data.expectedResponseDate?.toDate() || null,
        expectedActionDate: data.expectedActionDate?.toDate() || null,
        expectedResolutionDate: data.expectedResolutionDate?.toDate() || null,
        resolutionDate: data.resolutionDate?.toDate() || null,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
      } as Letter);
    });

    console.log('Total letters after processing:', letters.length);

    // Client-side filtering
    let filteredLetters = letters;
    
    if (filters.state) {
      filteredLetters = filteredLetters.filter((letter: Letter) => letter.state === filters.state);
    }
    
    if (filters.recipientDepartment) {
      filteredLetters = filteredLetters.filter(
        (letter: Letter) => letter.recipientDepartment === filters.recipientDepartment
      );
    }
    
    if (filters.issueCategory) {
      filteredLetters = filteredLetters.filter(
        (letter: Letter) => letter.issueCategory === filters.issueCategory
      );
    }
    
    if (filters.status) {
      filteredLetters = filteredLetters.filter((letter: Letter) => letter.status === filters.status);
    }

    if (filters.searchText) {
      const searchLower = filters.searchText.toLowerCase();
      filteredLetters = filteredLetters.filter(
        (letter: Letter) =>
          letter.subject.toLowerCase().includes(searchLower) ||
          letter.recipientName.toLowerCase().includes(searchLower) ||
          letter.recipientDepartment.toLowerCase().includes(searchLower) ||
          letter.issueDescription.toLowerCase().includes(searchLower) ||
          letter.referenceNumbers.some((ref: string) => ref.toLowerCase().includes(searchLower))
      );
    }

    if (filters.dateFrom) {
      filteredLetters = filteredLetters.filter(
        (letter: Letter) => new Date(letter.dateSent) >= filters.dateFrom!
      );
    }
    if (filters.dateTo) {
      filteredLetters = filteredLetters.filter(
        (letter: Letter) => new Date(letter.dateSent) <= filters.dateTo!
      );
    }

    // Sort by dateSent descending (newest first)
    filteredLetters.sort((a: Letter, b: Letter) => {
      const dateA = new Date(a.dateSent).getTime();
      const dateB = new Date(b.dateSent).getTime();
      return dateB - dateA;
    });

    console.log('Returning', filteredLetters.length, 'filtered and sorted letters');
    
    // Return all filtered letters (pagination handled in component)
    // This is fine for ~1000 letters
    return filteredLetters;
  } catch (error) {
    console.error('Error in getLetters:', error);
    throw error;
  }
}

export async function uploadFile(
  file: File,
  userId: string,
  letterId: string
): Promise<{ storagePath: string; downloadURL: string }> {
  const fileRef = ref(storage, `letters/${userId}/${letterId}/${Date.now()}_${file.name}`);
  await uploadBytes(fileRef, file);
  const downloadURL = await getDownloadURL(fileRef);
  return {
    storagePath: fileRef.fullPath,
    downloadURL,
  };
}

export async function addResponse(
  letterId: string,
  response: Omit<Response, 'id'>
): Promise<string> {
  const responseData = {
    ...response,
    dateReceived: Timestamp.fromDate(new Date(response.dateReceived)),
    createdAt: Timestamp.now(),
  };

  const docRef = await addDoc(
    collection(db, 'letters', letterId, 'responses'),
    responseData
  );
  return docRef.id;
}

export async function getResponses(letterId: string): Promise<Response[]> {
  const querySnapshot = await getDocs(
    query(collection(db, 'letters', letterId, 'responses'), orderBy('dateReceived', 'desc'))
  );
  const responses: Response[] = [];

  querySnapshot.forEach((doc) => {
    const data = doc.data();
    responses.push({
      id: doc.id,
      ...data,
      dateReceived: data.dateReceived?.toDate() || new Date(),
      createdAt: data.createdAt?.toDate() || new Date(),
    } as Response);
  });

  return responses;
}

