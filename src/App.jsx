import "./App.css";
import { useState, useEffect } from "react";
import { auth, db } from "./firebase";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut
} from "firebase/auth";

import {
  collection,
  doc,
  setDoc,
  getDocs,
  updateDoc,
  getDoc
} from "firebase/firestore";

import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

/* ===== LEAFLET IKONER ===== */
const greenIcon = new L.Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/190/190411.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

const redIcon = new L.Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/190/190406.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

export default function App() {
  /* ===== STATE ===== */
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");

  const [user, setUser] = useState(null);
  const [friends, setFriends] = useState([]);
  const [myStatus, setMyStatus] = useState("har");
  const [position, setPosition] = useState([63.4305, 10.3951]);
  const [activeTab, setActiveTab] = useState("account");
  const [newFriend, setNewFriend] = useState("");

  /* ===== REGISTER ===== */
  const register = async () => {
    if (!username) return alert("Skriv inn brukernavn");

    try {
      const res = await createUserWithEmailAndPassword(auth, email, password);
      setUser(res.user);

      await setDoc(doc(db, "users", res.user.uid), {
        email,
        username,
        status: "har",
        lat: position[0],
        lng: position[1],
        owes: {},
        friends: []
      });
    } catch (err) {
      alert(err.message);
    }
  };

  /* ===== LOGIN ===== */
  const login = async () => {
    try {
      const res = await signInWithEmailAndPassword(auth, email, password);
      setUser(res.user);
    } catch (err) {
      alert(err.message);
    }
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
    setFriends([]);
  };

  /* ===== LAST MIN PROFIL ===== */
  useEffect(() => {
    if (!user) return;

    const loadProfile = async () => {
      const snap = await getDoc(doc(db, "users", user.uid));
      if (snap.exists()) {
        setUsername(snap.data().username);
        setMyStatus(snap.data().status || "har");
      }
    };

    loadProfile();
  }, [user]);

  /* ===== LIVE GPS ===== */
  useEffect(() => {
    if (!user) return;

    const watch = navigator.geolocation.watchPosition((pos) => {
      const newPos = [pos.coords.latitude, pos.coords.longitude];
      setPosition(newPos);

      updateDoc(doc(db, "users", user.uid), {
        lat: newPos[0],
        lng: newPos[1]
      });
    });

    return () => navigator.geolocation.clearWatch(watch);
  }, [user]);

  /* ===== HENT VENNER ===== */
  const fetchFriends = async () => {
    if (!user) return;

    const snap = await getDocs(collection(db, "users"));
    let me = {};
    let list = [];

    snap.forEach((d) => {
      if (d.id === user.uid) me = d.data();
    });

    snap.forEach((d) => {
      if (me.friends?.includes(d.id)) {
        list.push({ id: d.id, ...d.data() });
      }
    });

    setFriends(list);
    setMyStatus(me.status || "har");
  };

  useEffect(() => {
    if (!user) return;
    fetchFriends();
    const i = setInterval(fetchFriends, 5000);
    return () => clearInterval(i);
  }, [user]);

  /* ===== STATUS ===== */
  const updateStatus = async (status) => {
    setMyStatus(status);
    await updateDoc(doc(db, "users", user.uid), { status });
  };

  /* ===== GI SNUS ===== */
  const giveSnus = async (friendId) => {
    const ref = doc(db, "users", friendId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;

    const data = snap.data();
    const owes = { ...data.owes };
    owes[user.uid] = (owes[user.uid] || 0) + 1;

    await updateDoc(ref, { owes });
    fetchFriends();
  };

  /* ===== LEGG TIL VENN ===== */
  const addFriend = async () => {
    const snap = await getDocs(collection(db, "users"));
    let friendId = null;

    snap.forEach((d) => {
      if (d.data().email === newFriend) friendId = d.id;
    });

    if (!friendId) return alert("Bruker ikke funnet");

    const myRef = doc(db, "users", user.uid);
    const mySnap = await getDoc(myRef);
    const list = mySnap.data().friends || [];

    if (!list.includes(friendId)) {
      list.push(friendId);
      await updateDoc(myRef, { friends: list });
    }

    setNewFriend("");
    fetchFriends();
  };

  /* ===== LOGIN SIDE ===== */
  if (!user) {
    return (
      <div className="login-container">
        <div className="login-card">
          <h1>SnusBrothers</h1>
          <input placeholder="Brukernavn" value={username} onChange={e => setUsername(e.target.value)} />
          <input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
          <input type="password" placeholder="Passord" value={password} onChange={e => setPassword(e.target.value)} />
          <button onClick={login}>Logg inn</button>
          <button onClick={register}>Registrer</button>
        </div>
      </div>
    );
  }

  /* ===== APP ===== */
  return (
    <div className="app-container">
      <header>
        <h2>SnusBrothers</h2>
        <span>{username}</span>
        <button onClick={logout}>Logg ut</button>
      </header>

      <nav>
        <button onClick={() => setActiveTab("account")}>Konto</button>
        <button onClick={() => setActiveTab("friends")}>Venner</button>
        <button onClick={() => setActiveTab("map")}>Kart</button>
      </nav>

      <main>
        {activeTab === "account" && (
          <div>
            <h3>Status</h3>

            <button onClick={() => updateStatus("har")}>Har snus</button>
            <button onClick={() => updateStatus("trenger")}>Trenger snus</button>

            <button
              style={{ background: "#ef4444", color: "white", marginTop: 10 }}
              onClick={() => updateStatus("trenger")}
            >
              🚨 Trenger snus NÅ
            </button>

            <p>{myStatus === "har" ? "✓ Har snus" : "⚠ Trenger snus"}</p>
          </div>
        )}

        {activeTab === "friends" && (
          <>
            <input
              placeholder="Vennens email"
              value={newFriend}
              onChange={e => setNewFriend(e.target.value)}
            />
            <button onClick={addFriend}>Legg til venn</button>

            {friends.map((f) => (
              <div key={f.id}>
                <strong>{f.username || f.email}</strong>
                <p>Status: {f.status}</p>
                <p>Skylder deg: {f.owes?.[user.uid] || 0}</p>
                <button onClick={() => giveSnus(f.id)}>Gi snus</button>
              </div>
            ))}
          </>
        )}

        {activeTab === "map" && (
          <div className="map-container-full">
            <MapContainer
              center={position}
              zoom={13}
              className="leaflet-container-full"
              whenReady={(map) => {
                setTimeout(() => map.target.invalidateSize(), 300);
              }}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              <Marker position={position} icon={myStatus === "har" ? greenIcon : redIcon}>
                <Popup>Du er her – {myStatus}</Popup>
              </Marker>

              {friends.map(
                (f) =>
                  f.lat &&
                  f.lng && (
                    <Marker
                      key={f.id}
                      position={[f.lat, f.lng]}
                      icon={f.status === "har" ? greenIcon : redIcon}
                    >
                      <Popup>
                        {f.username || f.email}
                        <br />
                        Skylder deg: {f.owes?.[user.uid] || 0}
                      </Popup>
                    </Marker>
                  )
              )}
            </MapContainer>
          </div>
        )}
      </main>
    </div>
  );
}


