import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  sendEmailVerification,
  signOut,
  updateProfile
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAEITUbJqJrfqggfOyI_1MO348BaJoxWXk",
  authDomain: "skate-dc67d.firebaseapp.com",
  projectId: "skate-dc67d",
  storageBucket: "skate-dc67d.firebasestorage.app",
  messagingSenderId: "715352050930",
  appId: "1:715352050930:web:795fdb96c92b18d048946b",
  measurementId: "G-J4NKBVECMM"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const ADMIN_EMAIL = "order@intern7zsa.net";
const users = collection(db, "users");
const products = collection(db, "products");
const orders = collection(db, "orders");

function isAdmin(user = auth.currentUser) {
  return Boolean(user && user.email && user.email.toLowerCase() === ADMIN_EMAIL);
}

function plainDate(value) {
  if (value && typeof value.toDate === "function") return value.toDate().getTime();
  return Number(value) || Date.now();
}

window.firebaseReady = Promise.resolve();
window.shopFirebase = {
  get currentUser() { return auth.currentUser; },
  isAdmin,
  onAuthStateChanged(callback) { return onAuthStateChanged(auth, callback); },
  async refreshCurrentUser() {
    if (!auth.currentUser) return null;
    await auth.currentUser.reload();
    return auth.currentUser;
  },
  async register(name, email, password) {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName: name });
    await setDoc(doc(users, credential.user.uid), {
      name,
      email: credential.user.email,
      createdAt: serverTimestamp()
    });
    let verificationError = "";
    if (credential.user.email.toLowerCase() === ADMIN_EMAIL) {
      try {
        await sendEmailVerification(credential.user);
      } catch (error) {
        verificationError = error.message || "Could not send the verification email.";
      }
    }
    return { user: credential.user, verificationError };
  },
  async login(email, password) {
    return (await signInWithEmailAndPassword(auth, email, password)).user;
  },
  async resetPassword(email) {
    await sendPasswordResetEmail(auth, email);
  },
  async sendVerificationEmail() {
    if (!auth.currentUser) throw new Error("Sign in first.");
    await sendEmailVerification(auth.currentUser);
  },
  async logout() { await signOut(auth); },
  async listProducts() {
    const snapshot = await getDocs(query(products, orderBy("name")));
    return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
  },
  async saveProduct(product) {
    const ref = await addDoc(products, { ...product, createdAt: serverTimestamp() });
    return ref.id;
  },
  async listOrders(all = false) {
    const user = auth.currentUser;
    if (!user) throw new Error("Sign in to view orders.");
    const source = all && isAdmin()
      ? query(orders, orderBy("createdAt", "desc"))
      : query(orders, where("userId", "==", user.uid));
    const snapshot = await getDocs(source);
    return snapshot.docs.map((item) => {
      const data = item.data();
      return { id: item.id, ...data, dbOrderId: item.id, date: plainDate(data.createdAt || data.date) };
    }).sort((a, b) => b.date - a.date);
  },
  async saveOrder(order) {
    const user = auth.currentUser;
    if (!user) throw new Error("Sign in before placing an order.");
    const ref = await addDoc(orders, {
      userId: user.uid,
      name: order.name,
      email: order.email,
      phone: order.phone,
      address: order.address,
      method: order.method,
      items: order.items,
      sub: order.sub,
      discount: order.discount,
      total: order.total,
      paymentStatus: order.method === "cod" ? "unpaid" : "pending",
      orderStatus: "pending",
      createdAt: serverTimestamp()
    });
    return ref.id;
  },
  async updateOrderStatus(orderId, status) {
    await updateDoc(doc(orders, orderId), { orderStatus: status });
  },
  async listCustomers() {
    if (!isAdmin()) throw new Error("Administrator access is required.");
    const snapshot = await getDocs(query(users, orderBy("createdAt", "desc")));
    return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
  },
  async deleteProduct(productId) {
    await deleteDoc(doc(products, productId));
  }
};
window.firebaseReady = Promise.resolve(window.shopFirebase);
