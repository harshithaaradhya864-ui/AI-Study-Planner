import { useEffect, useState } from "react";
import { auth, db } from "../firebaseConfig";
import { collection, getDocs, query, orderBy } from "firebase/firestore";

const SavedPlans = () => {
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPlans = async () => {
      const user = auth.currentUser;

      if (!user || !user.uid) {
        setPlans([]);
        setLoading(false);
        return;
      }

      try {
        // Read: users/<uid>/studyPlans
        const colRef = collection(db, "users", user.uid, "studyPlans");

        // Optional: order newest first
        const q = query(colRef, orderBy("createdAt", "desc"));

        const querySnapshot = await getDocs(q);
        const data = querySnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        setPlans(data);
      } catch (error) {
        console.error("Error loading saved plans:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPlans();
  }, []);

  return (
    <div className="max-w-5xl mx-auto p-6 text-cyan-100">
      <h1 className="text-3xl font-bold mb-6 neon-text">📂 Saved Study Timetables</h1>

      {loading ? (
        <p className="text-cyan-400">Loading...</p>
      ) : plans.length === 0 ? (
        <p className="text-cyan-400">No saved plans found.</p>
      ) : (
        plans.map((plan) => (
          <div key={plan.id} className="neon-card p-6 rounded-xl mb-6">
            <h2 className="text-xl font-semibold mb-2">
              Saved on{" "}
              {plan.createdAt
                ? new Date(plan.createdAt).toLocaleString()
                : "Unknown date"}
            </h2>

            <ul className="space-y-2">
              {plan.plan?.map((line: string, index: number) => (
                <li key={index}>{line}</li>
              ))}
            </ul>
          </div>
        ))
      )}
    </div>
  );
};

export default SavedPlans;
