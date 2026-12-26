import Membership from "./Membership";
import { prune } from "./reminders";
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  useCallback,
} from "react";
import { Alert, AppState, Text } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "@/libs/supabase";
import { fresh, combine, type Snapshot } from "./offline";
import { clean, loadKitchen, changes, readGuest, type Kitchen } from "./sync";
import { defaults, settings, type Household } from "./household";
import { Page, S } from "@/components/redesign/ui";
type Edit = (k: Kitchen) => Kitchen;
type Value = {
  state: Kitchen;
  home: Household;
  owner: string;
  status: string;
  conflict: boolean;
  sync: (choice?: "device" | "cloud") => void;
  save: (edit: Edit) => Promise<boolean>;
  update: (patch: Partial<Household>) => void;
};
const Context = createContext<Value | null>(null);
export function useBox() {
  const c = useContext(Context);
  if (!c) throw Error("Kitchen missing");
  return c;
}
export function KitchenProvider({ children }: { children: React.ReactNode }) {
  const [user, set] = useState<string>();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, s) =>
      set(s?.user.id ?? "guest"),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  if (!user)
    return (
      <Page header={false}>
        <Text style={S.body}>Opening your kitchen…</Text>
      </Page>
    );
  return (
    <>
      <Membership owner={user} />
      <Storage key={user} owner={user}>
        {children}
      </Storage>
    </>
  );
}
function Storage({
  owner,
  children,
}: {
  owner: string;
  children: React.ReactNode;
}) {
  const guest = owner === "guest",
    key = "ej:mobile:v2:" + owner;
  const [value, show] = useState<Snapshot>(),
    [home, setHome] = useState(defaults),
    [status, note] = useState("Opening kitchen…"),
    [conflict, setConflict] = useState(false);
  const current = useRef(fresh),
    prefs = useRef(defaults),
    working = useRef(false),
    alive = useRef(true);
  const serial = useRef(Promise.resolve());
  const persist = useCallback(
    (next: Snapshot) => {
      current.current = next;
      show(next);
      const op = serial.current.then(() =>
        AsyncStorage.setItem(key, JSON.stringify(next)),
      );
      serial.current = op.catch(() => note("Could not save to this device."));
      return op;
    },
    [key],
  );
  const sync = useCallback(
    async (choice?: "device" | "cloud") => {
      if (guest || working.current || !alive.current) return;
      working.current = true;
      try {
        const before = current.current;
        const remote = await loadKitchen(
          supabase,
          owner,
          before.state.selected,
        );
        if (!alive.current || current.current !== before) return;
        let next = remote.state;
        if (before.dirty) {
          next = combine(before.base, before.state, remote.state, choice);
          if (
            remote.legacy &&
            next.plan.some((m) => m.slot && m.slot !== "dinner")
          )
            throw Error("Meal sync needs an update.");
          const { error } = await supabase.rpc(
            remote.legacy ? "save_kitchen" : "save_meals",
            {
              owner_id: owner,
              expected_revision: remote.revision,
              ...changes(next, remote.savedIds),
            },
          );
          if (error) throw error;
        }
        if (!alive.current || current.current !== before) return;
        await persist({ state: next, base: next, dirty: false });
        setConflict(false);
        note("Synced");
      } catch (e) {
        if (e instanceof Error && e.message.startsWith("Conflict on")) {
          note(e.message);
          setConflict(true);
        } else
          note(
            current.current.dirty
              ? "Saved offline · waiting to sync"
              : "Offline · showing this device",
          );
      } finally {
        working.current = false;
      }
    },
    [guest, owner, persist],
  );
  useEffect(() => {
    alive.current = true;
    let ready = false;
    void AsyncStorage.multiGet([key, key + ":home"])
      .then((entries) => {
        if (!alive.current) return;
        const raw = entries[0]?.[1],
          saved = entries[1]?.[1];
        if (raw) {
          const v = JSON.parse(raw);
          current.current = {
            state: readGuest(JSON.stringify(v.state)),
            base: readGuest(JSON.stringify(v.base)),
            dirty: v.dirty === true,
          };
        }
        if (saved) {
          prefs.current = settings.parse(JSON.parse(saved));
          setHome(prefs.current);
        }
        show(current.current);
        ready = true;
        note(guest ? "On this device" : "Checking for changes…");
        void sync();
      })
      .catch(() =>
        note("Unable to read this kitchen. Reopen the app to retry."),
      );
    const check = () => {
      if (ready && AppState.currentState === "active") void sync();
    };
    const sub = AppState.addEventListener("change", check);
    const timer = setInterval(check, 30000);
    return () => {
      alive.current = false;
      clearInterval(timer);
      sub.remove();
    };
  }, [key, guest, sync]);
  async function save(edit: Edit) {
    try {
      if (!alive.current) return false;
      const old = current.current;
      const next = readGuest(JSON.stringify(clean(edit(old.state))));
      await persist({
        state: next,
        base: guest ? next : old.base,
        dirty: !guest,
      });
      if (!guest) {
        note("Saved on device · syncing");
        void sync();
      }
      return true;
    } catch (e) {
      Alert.alert(
        "Check this change",
        e instanceof Error ? e.message : "Unable to save",
      );
      return false;
    }
  }
  function update(patch: Partial<Household>) {
    if (!alive.current) return;
    prefs.current = settings.parse({
      ...prefs.current,
      ...patch,
      photos: { ...prefs.current.photos, ...patch.photos },
    });
    setHome(prefs.current);
    const raw = JSON.stringify(prefs.current);
    serial.current = serial.current
      .then(() => AsyncStorage.setItem(key + ":home", raw))
      .catch(() => note("Could not save settings."));
  }
  useEffect(() => {
    if (value) void prune(owner, value.state.plan).catch(() => {});
  }, [value, owner]);
  if (!value)
    return (
      <Page header={false}>
        <Text style={S.body}>{status}</Text>
      </Page>
    );
  return (
    <Context.Provider
      value={{
        state: value.state,
        home,
        owner,
        status,
        conflict,
        sync,
        save,
        update,
      }}
    >
      {children}
    </Context.Provider>
  );
}
