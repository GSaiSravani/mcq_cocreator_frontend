import React from 'react';

const LoadingOverlay = ({ isLoading }) => {
    if (!isLoading) return null;
    return (
        <div className="loading-overlay">Loading...</div>
    );
};

export default LoadingOverlay;