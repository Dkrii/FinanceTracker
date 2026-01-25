// ============================================
// Firestore Security Rules
// ============================================
// Deploy this file to Firebase Console > Firestore > Rules
// Or use Firebase CLI: firebase deploy --only firestore:rules

/*
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Helper function to check if user is authenticated
    function isAuthenticated() {
      return request.auth != null;
    }
    
    // Helper function to check if user owns the document
    function isOwner(userId) {
      return isAuthenticated() && request.auth.uid == userId;
    }
    
    // Helper function to check if it's their own data
    function isOwnData() {
      return isAuthenticated() && request.auth.uid == resource.data.uid;
    }
    
    // Helper function for creating own data
    function isCreatingOwnData() {
      return isAuthenticated() && request.auth.uid == request.resource.data.uid;
    }
    
    // ============================================
    // Users Collection
    // ============================================
    match /users/{userId} {
      // Users can only read/write their own document
      allow read: if isOwner(userId);
      allow create: if isOwner(userId);
      allow update: if isOwner(userId);
      allow delete: if isOwner(userId);
      
      // Validate user data on write
      allow write: if isOwner(userId)
        && request.resource.data.keys().hasAll(['email', 'fullName', 'createdAt'])
        && request.resource.data.email is string
        && request.resource.data.fullName is string;
    }
    
    // ============================================
    // Transactions Collection
    // ============================================
    match /transactions/{transactionId} {
      // Users can only read their own transactions
      allow read: if isOwnData();
      
      // Users can only create transactions for themselves
      allow create: if isCreatingOwnData()
        && request.resource.data.keys().hasAll(['uid', 'title', 'amount', 'type', 'category', 'date', 'createdAt', 'updatedAt'])
        && request.resource.data.title is string
        && request.resource.data.amount is number
        && request.resource.data.type in ['income', 'expense']
        && request.resource.data.category is string;
      
      // Users can only update their own transactions
      allow update: if isOwnData()
        && request.resource.data.uid == resource.data.uid; // Can't change ownership
      
      // Users can only delete their own transactions (soft delete preferred)
      allow delete: if isOwnData();
    }
    
    // ============================================
    // Categories Collection
    // ============================================
    match /categories/{categoryId} {
      // Anyone authenticated can read system categories
      // Users can read their own custom categories
      allow read: if isAuthenticated() 
        && (resource.data.uid == 'system' || resource.data.uid == request.auth.uid);
      
      // Users can only create custom categories for themselves
      allow create: if isCreatingOwnData()
        && request.resource.data.isCustom == true
        && request.resource.data.uid != 'system';
      
      // Users can only update their own custom categories
      allow update: if isOwnData()
        && resource.data.isCustom == true;
      
      // Users can only delete their own custom categories
      allow delete: if isOwnData()
        && resource.data.isCustom == true;
    }
    
    // ============================================
    // Deny all other access
    // ============================================
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
*/

// Export rules as string for reference
export const FIRESTORE_RULES = `
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    function isAuthenticated() {
      return request.auth != null;
    }
    
    function isOwner(userId) {
      return isAuthenticated() && request.auth.uid == userId;
    }
    
    function isOwnData() {
      return isAuthenticated() && request.auth.uid == resource.data.uid;
    }
    
    function isCreatingOwnData() {
      return isAuthenticated() && request.auth.uid == request.resource.data.uid;
    }
    
    match /users/{userId} {
      allow read, write: if isOwner(userId);
    }
    
    match /transactions/{transactionId} {
      allow read: if isOwnData();
      allow create: if isCreatingOwnData();
      allow update: if isOwnData() && request.resource.data.uid == resource.data.uid;
      allow delete: if isOwnData();
    }
    
    match /categories/{categoryId} {
      allow read: if isAuthenticated() 
        && (resource.data.uid == 'system' || resource.data.uid == request.auth.uid);
      allow create: if isCreatingOwnData() && request.resource.data.isCustom == true;
      allow update, delete: if isOwnData() && resource.data.isCustom == true;
    }
  }
}
`;
