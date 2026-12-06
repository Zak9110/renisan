export default function Loading() {
  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-24 lg:grid-cols-[1fr_21rem]" aria-busy="true">
      <div className="card-3d overflow-hidden">
        <div className="skeleton aspect-[16/9] w-full rounded-none sm:aspect-[21/10]" />
        <div className="flex flex-col gap-4 p-8">
          <div className="flex gap-4">
            <div className="skeleton size-14" />
            <div className="flex flex-1 flex-col gap-2">
              <div className="skeleton h-7 w-3/4" />
              <div className="skeleton h-4 w-1/3" />
            </div>
          </div>
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-5/6" />
        </div>
      </div>
      <div className="card-3d flex flex-col gap-3 p-5">
        <div className="skeleton h-24 w-full" />
        <div className="skeleton h-12 w-full" />
      </div>
    </div>
  );
}
