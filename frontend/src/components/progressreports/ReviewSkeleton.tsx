/**
 * ReviewSkeleton Component
 * Skeleton loading สำหรับหน้า Review Detail
 */

export function ReviewSkeleton() {
    return (
        <div className="space-y-6 animate-pulse">
            {/* Header */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100">
                <div className="flex justify-between items-start">
                    <div className="space-y-2">
                        <div className="h-8 w-64 bg-gray-200 rounded" />
                        <div className="h-4 w-48 bg-gray-100 rounded" />
                    </div>
                    <div className="h-8 w-24 bg-gray-100 rounded-xl" />
                </div>
            </div>

            {/* Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Left */}
                <div className="bg-white rounded-2xl p-5 border border-gray-100 space-y-4">
                    <div className="h-4 w-32 bg-gray-200 rounded" />
                    <div className="h-32 bg-gray-100 rounded-xl" />
                    <div className="h-4 w-20 bg-gray-100 rounded" />
                </div>

                {/* Right */}
                <div className="md:col-span-2 space-y-6">
                    <div className="bg-white rounded-2xl p-6 border border-gray-100 space-y-4">
                        <div className="h-4 w-40 bg-gray-200 rounded" />
                        <div className="h-24 bg-gray-100 rounded-xl" />
                    </div>
                    <div className="bg-gray-900 rounded-2xl p-6 space-y-4">
                        <div className="h-4 w-32 bg-gray-800 rounded" />
                        <div className="h-20 bg-gray-800 rounded-xl" />
                        <div className="flex gap-3">
                            <div className="flex-1 h-12 bg-gray-800 rounded-xl" />
                            <div className="flex-[2] h-12 bg-gray-800 rounded-xl" />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
