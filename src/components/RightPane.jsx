import React, { useState } from 'react';

const RightPane = ({ filteredMcqs, unitData }) => {
    const [showSavedOutcomes, setShowSavedOutcomes] = useState(true);

    return (
        <aside className="bg-slate-50 p-5 border-l border-gray-200 overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-700 mb-4">Questions</h3>
            <nav>
                <ul className="flex flex-wrap gap-2">
                    {filteredMcqs.map((mcq, index) => (
                        <li key={mcq.question_id}>
                            <a 
                                href={`#mcq-${index}`} 
                                onClick={(e) => { 
                                    e.preventDefault(); 
                                    const element = document.getElementById(`mcq-${index}`);
                                    if(element) element.scrollIntoView({ behavior: 'smooth' }); 
                                }}
                                className="flex items-center justify-center w-8 h-8 border border-blue-600 text-blue-600 rounded-full font-semibold transition hover:bg-blue-600 hover:text-white"
                            >
                                {index + 1}
                            </a>
                        </li>
                    ))}
                </ul>
            </nav>

            {unitData && unitData.learningOutcomes && unitData.learningOutcomes.length > 0 && (
                <div className="mt-8 pt-4 border-t border-gray-300">
                    <div className="flex justify-between items-center mb-2">
                        <h4 className="text-lg font-semibold text-gray-700">Unit Outcomes</h4>
                        <button 
                            className="py-1 px-2 bg-gray-600 text-white text-xs font-semibold rounded-md hover:bg-gray-700" 
                            onClick={() => setShowSavedOutcomes(!showSavedOutcomes)}>
                            {showSavedOutcomes ? 'Hide' : 'Show'}
                        </button>
                    </div>
                    {showSavedOutcomes && (
                        <ul className="space-y-2 list-disc list-inside text-sm">
                            {unitData.learningOutcomes.map((lo, i) => (
                                <li key={`saved-lo-${i}`} className="text-gray-800">{lo}</li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </aside>
    );
};

export default RightPane;