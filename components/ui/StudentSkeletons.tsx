const pulse = "animate-pulse motion-reduce:animate-none";
const bar = "rounded-md bg-slate-200";
const panel = "rounded-2xl border border-slate-200 bg-white shadow-sm";

export function MobileStudentsSkeleton({ tab }: { tab: "summary" | "list" | "quick" }) {
  return (
    <div role="status" aria-label="Öğrenciler yükleniyor..." className={pulse}>
      {tab === "summary" ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            {[0, 1].map((n) => (
              <div key={n} className={panel + " h-[127px] p-4"}>
                <div className={bar + " size-5"} />
                <div className={bar + " mt-4 h-6 w-10"} />
                <div className={bar + " mt-3 h-3 w-2/3"} />
              </div>
            ))}
          </div>
          <div className="mt-5 flex h-11 items-center">
            <div className={bar + " h-4 w-36"} />
          </div>
          <div className={panel + " divide-y divide-slate-100 px-4"}>
            {[0, 1, 2].map((n) => (
              <div key={n} className="flex h-[59px] flex-col justify-center gap-3">
                <div className={bar + " h-3 w-1/2"} />
                <div className={bar + " h-1.5 w-full"} />
              </div>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <div className={bar + " h-11"} />
            <div className={bar + " h-11"} />
          </div>
          <div className={bar + " mb-4 mt-7 h-4 w-40"} />
          <div className={panel + " h-[245px] space-y-11 p-5"}>
            {[0, 1, 2, 3].map((n) => (
              <div key={n} className={bar + " h-4 w-2/3"} />
            ))}
          </div>
        </>
      ) : (
        <>
          {tab === "quick" && <div className={bar + " mb-4 h-20"} />}
          <div className={panel + " h-[50px]"} />
          <div className="mt-3 grid h-12 grid-cols-2 gap-2">
            {tab === "list" && <div className={panel} />}
            <div className={panel + (tab === "quick" ? " col-span-2" : "")} />
          </div>
          <div className="mt-4 space-y-3">
            {[0, 1, 2, 3].map((n) => (
              <div key={n} className={panel + " px-4"}>
                <div className="flex h-[76px] items-center gap-3">
                  <div className={bar + " size-11"} />
                  <div className="flex-1 space-y-2">
                    <div className={bar + " h-4 w-2/3"} />
                    <div className={bar + " h-3 w-1/2"} />
                  </div>
                </div>
                {tab === "list" && (
                  <div className="flex h-[49px] items-center border-t border-slate-100">
                    <div className={bar + " h-3 w-1/3"} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function DesktopStudentsSkeleton() {
  return (
    <div role="status" aria-label="Öğrenciler yükleniyor..." className={pulse + " hidden md:block"}>
      <div className="mb-6 flex h-[60px] items-center justify-between">
        <div className="space-y-3">
          <div className={bar + " h-7 w-48"} />
          <div className={bar + " h-4 w-32"} />
        </div>
        <div className={bar + " h-11 w-44"} />
      </div>
      <div className="card-premium mb-5 h-[196px] p-5">
        <div className={bar + " mt-2 mb-5 h-5 w-40"} />
        <div className="grid grid-cols-4 gap-2">
          {[0, 1, 2, 3].map((n) => (
            <div key={n} className={bar + " h-[78px]"} />
          ))}
        </div>
        <div className={bar + " mt-3 h-4 w-1/2"} />
      </div>
      <div className={bar + " mb-6 h-9 w-96"} />
      <div className="grid grid-cols-2 gap-5 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((n) => (
          <div key={n} className="card-premium h-[293px] space-y-4 p-5">
            <div className={bar + " size-11"} />
            <div className={bar + " h-5 w-2/3"} />
            <div className={bar + " h-3 w-1/2"} />
            <div className={bar + " h-2 w-full"} />
            <div className={bar + " h-3 w-1/3"} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function StudentDetailSkeleton() {
  return (
    <div
      role="status"
      aria-label="Öğrenci verileri yükleniyor..."
      className={
        pulse + " mobile-dashboard space-y-3 pb-24 pt-[env(safe-area-inset-top)] md:space-y-6 md:py-0"
      }
    >
      <div className="card-premium h-[287px] p-4 md:h-[272px] md:p-6">
        <div className={bar + " mt-3 h-4 w-24 md:mt-0"} />
        <div className="mt-6 flex items-center gap-3 md:mt-4">
          <div className={bar + " size-12 md:size-14"} />
          <div className="flex-1 space-y-2">
            <div className={bar + " h-5 w-2/3 md:w-64"} />
            <div className={bar + " h-4 w-1/2 md:w-48"} />
          </div>
        </div>
        <div className="mt-6 flex items-center gap-4">
          <div className="hidden size-24 rounded-full border-[6px] border-slate-200 md:block" />
          <div className="flex-1 space-y-4 md:max-w-64">
            <div className={bar + " h-4 w-1/2"} />
            <div className={bar + " h-2 w-full"} />
            <div className={bar + " h-4 w-2/3"} />
          </div>
        </div>
      </div>
      <div className="card-premium grid h-[70px] md:h-[58px] grid-cols-2 gap-2 p-3 md:grid-cols-3">
        <div className={bar} />
        <div className={bar + " hidden md:block"} />
        <div className={bar} />
      </div>
      <div className="card-premium h-96 space-y-5 p-4 md:p-6">
        <div className={bar + " h-6 w-full"} />
        <div className={bar + " h-5 w-40"} />
        {[0, 1, 2].map((n) => (
          <div key={n} className={bar + " h-14 w-full"} />
        ))}
      </div>
    </div>
  );
}
