import { useState } from "react";

const SPACES = [
  { id: "1", name: "Room A (4 seats)" },
  { id: "2", name: "Room B (6 seats)" },
  { id: "3", name: "Quiet Pod (1 seat)" },
  { id: "4", name: "Group Table (8 seats)" },
];

export default function SpaceBookingPage() {
  const [form, setForm] = useState({
    spaceId: "",
    date: "",
    startTime: "",
    endTime: "",
  });
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    setConfirmation("");

    if (form.endTime <= form.startTime) {
      setError("The end time must be after the start time.");
      return;
    }

    const space = SPACES.find((s) => s.id === form.spaceId);
    setConfirmation(
      `Booking request for ${space.name} on ${form.date} from ${form.startTime} to ${form.endTime} submitted.`,
    );
    setForm({ spaceId: "", date: "", startTime: "", endTime: "" });
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="mb-2 text-2xl font-semibold text-parchment">Book a study space</h1>
      <p className="mb-6 text-sm text-sage-MUTED">
        Requests are reviewed by a librarian. Conflict checking arrives next week.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-sage">Space</label>
          <select
            name="spaceId"
            value={form.spaceId}
            onChange={handleChange}
            required
            className="w-full rounded-md border border-gold-700/50 px-3 py-2 focus:border-emerald-500 focus:outline-none"
          >
            <option value="">Select a study space</option>
            {SPACES.map((space) => (
              <option key={space.id} value={space.id}>
                {space.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-sage">Date</label>
          <input
            type="date"
            name="date"
            value={form.date}
            onChange={handleChange}
            required
            className="w-full rounded-md border border-gold-700/50 px-3 py-2 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-sage">Start</label>
            <input
              type="time"
              name="startTime"
              value={form.startTime}
              onChange={handleChange}
              required
              className="w-full rounded-md border border-gold-700/50 px-3 py-2 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-sage">End</label>
            <input
              type="time"
              name="endTime"
              value={form.endTime}
              onChange={handleChange}
              required
              className="w-full rounded-md border border-gold-700/50 px-3 py-2 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <p className="rounded-md border border-red-900/50 bg-red-950/40 px-3 py-2 text-sm text-red-300">{error}</p>
        )}
        {confirmation && (
          <p className="rounded-md border border-riddler-600/60 bg-riddler-800 px-3 py-2 text-sm text-riddler-300">
            {confirmation}
          </p>
        )}

        <button
          type="submit"
          className="w-full rounded-md bg-gold-400 px-4 py-2 font-medium text-riddler-950 transition hover:bg-gold-300 disabled:opacity-50"
        >
          Request Booking
        </button>
      </form>
    </div>
  );
}