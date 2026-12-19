import { initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  collection,
  doc,
  onSnapshot,
  writeBatch,
  deleteField,
} from "firebase/firestore";
import { changes, decode } from "./sync.mjs";
export function connect(config, report) {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  });
  let stop = () => {},
    generation = 0;
  if (import.meta.env.MODE === "emulator") {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", {
      disableWarnings: true,
    });
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
  }
  const observe = onAuthStateChanged(auth, (user) => {
    stop();
    const session = ++generation;
    if (!user) {
      report({});
      return;
    }
    const ref = collection(db, "users", user.uid, "items");
    const save = (before, after) => {
      if (session !== generation || auth.currentUser?.uid !== user.uid)
        throw Error("Account changed");
      const batch = writeBatch(db);
      for (const op of changes(before, after)) {
        const target = doc(ref, op.id);
        if (op.remove) batch.delete(target);
        else if (op.newItem) batch.set(target, op.fields);
        else {
          const patch = {};
          if (op.fields.details) patch.details = op.fields.details;
          for (const [s, on] of Object.entries(op.fields.checks || {}))
            patch["checks." + s] = on || deleteField();
          batch.update(target, patch);
        }
      }
      return batch.commit();
    };
    report({ user, loading: true });
    stop = onSnapshot(
      ref,
      { includeMetadataChanges: true },
      (snapshot) => {
        if (generation !== session) return;
        const { fromCache, hasPendingWrites } = snapshot.metadata;
        if (fromCache && snapshot.empty && !hasPendingWrites) {
          report({ user, loading: true, cached: true });
          return;
        }
        const data = decode(
          snapshot.docs.map((d) => ({ id: d.id, fields: d.data() })),
        );
        report({
          user,
          save,
          data,
          cached: fromCache,
          pending: hasPendingWrites,
        });
      },
      () => {
        if (session === generation) report({ user, failed: true });
      },
    );
  });
  return {
    login: () => signInWithPopup(auth, new GoogleAuthProvider()),
    logout: () => signOut(auth),
    dispose: () => {
      generation++;
      stop();
      observe();
    },
  };
}
