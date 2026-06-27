/**
 * StudentDetailSkeleton Component
 * Skeleton loading สำหรับหน้า Student Log Detail
 */

export function StudentDetailSkeleton() {
    return (
        <div className="w-full max-w-4xl mx-auto py-10 px-4 space-y-6 animate-pulse">
            {/* Header Skeleton */}
            <div className="rounded-2xl bg-gradient-to-r from-orange-500 to-orange-400 p-8">
                <div className="h-4 w-24 bg-white/30 rounded mb-3" />
                <div className="h-8 w-64 bg-white/30 rounded" />
            </div>

            {/* Assignment Card Skeleton */}
            <div className="bg-white rounded-2xl p-8 border border-gray-200">
                <div className="h-5 w-32 bg-gray-200 rounded mb-4" />
                <div className="h-6 w-3/4 bg-gray-200 rounded mb-3" />
                <div className="h-4 w-48 bg-gray-100 rounded mb-6" />
                <div className="space-y-2">
                    <div className="h-4 w-full bg-gray-100 rounded" />
                    <div className="h-4 w-5/6 bg-gray-100 rounded" />
                    <div className="h-4 w-4/6 bg-gray-100 rounded" />
                </div>
            </div>

            {/* Submission Card Skeleton */}
            <div className="bg-white rounded-2xl p-8 border border-gray-200">
                <div className="h-6 w-40 bg-gray-200 rounded mb-6" />
                <div className="h-24 w-full bg-gray-100 rounded-xl mb-4" />
                <div className="h-32 w-full bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl mb-4" />
                <div className="h-12 w-full bg-orange-200 rounded-xl" />
            </div>
        </div>
    );
}
