/**
 * LoadingSkeleton Component
 * Skeleton cards ระหว่างโหลดข้อมูล
 */

export function LoadingSkeleton() {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                    key={i}
                    className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm animate-pulse"
                >
                    {/* Date placeholder */}
                    <div className="flex items-center justify-between mb-4">
                        <div className="h-6 w-28 bg-gray-200 rounded-md" />
                        <div className="h-5 w-16 bg-gray-100 rounded-full" />
                    </div>

                    {/* Student info placeholder */}
                    <div className="mb-4">
                        <div className="h-3 w-16 bg-gray-100 rounded mb-2" />
                        <div className="h-5 w-32 bg-gray-200 rounded mb-1" />
                        <div className="h-3 w-20 bg-gray-100 rounded" />
                    </div>

                    {/* Topic placeholder */}
                    <div className="bg-gray-50 p-3 rounded-xl mb-6">
                        <div className="h-3 w-20 bg-gray-200 rounded mb-2" />
                        <div className="h-4 w-full bg-gray-200 rounded mb-1" />
                        <div className="h-4 w-3/4 bg-gray-200 rounded" />
                    </div>

                    {/* Button placeholder */}
                    <div className="h-12 w-full bg-gray-200 rounded-xl" />
                </div>
            ))}
        </div>
    );
}
