export const metadata = { title: "Messages · CollectorHub" };

export default function MessagesPage() {
  return (
    <div className="surface hidden min-h-[24rem] place-items-center p-10 text-center lg:grid">
      <div>
        <h2 className="font-display text-xl font-bold">Select a conversation</h2>
        <p className="mt-1 text-mute">Pick one on the left to read it here.</p>
      </div>
    </div>
  );
}
