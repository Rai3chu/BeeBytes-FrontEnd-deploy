import { useEffect, useState } from 'react';
import './Avatar.css';


export default function Avatar({ src, nome, className = '' }) {
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    setFalhou(false);
  }, [src]);

  if (src && !falhou) {
    return (
      <img
        src={src}
        alt={nome || 'Avatar'}
        className={className}
        onError={() => setFalhou(true)}
      />
    );
  }

  return (
    <div className={`${className} avatar-inicial`} aria-label={nome || 'Avatar'}>
      {(nome || '?').trim().charAt(0).toUpperCase()}
    </div>
  );
}