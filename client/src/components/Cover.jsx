// Imagem de capa; sem imagem, mostra um bloco gráfico verde-lima.
export default function Cover({ src, alt = '', className = '' }) {
  return (
    <div className={`cover ${src ? '' : 'empty'} ${className}`}>
      {src && <img src={src} alt={alt} loading="lazy" />}
    </div>
  );
}
