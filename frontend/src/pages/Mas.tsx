import { Link } from 'react-router-dom';
import { Pagina } from '../app/Pagina';
import { useRol } from '../app/RoleProvider';
import { DESCRIPCION_MAS, NAV } from '../config/nav';
import { RUTAS } from '../config/routes';
import { ButtonLink, Card, cx, Icon } from '../ui';
import g from './pages.module.css';

/** Pantalla «Más» del celular: exactamente las opciones del grupo «Más» del menú lateral. */
export default function Mas() {
  const { rol, hogarId } = useRol();
  const nav = NAV[rol];
  return (
    <Pagina titulo="Más">
      <Card>
        <ul className={g.lista}>
          {nav.mas.map((it) => (
            <li key={it.id}>
              <Link to={it.to} className={g.filaLink}>
                <span className={cx(g.iconoCaja, it.icon === 'chat' && g.iconoCajaOscura)}>
                  <Icon name={it.icon} size={28} />
                </span>
                <span className={g.texto2}>
                  <span className="strong">{it.label}</span>
                  <span className="muted">{DESCRIPCION_MAS[`${rol}:${it.id}`]}</span>
                </span>
                <span className={g.chev} aria-hidden="true">
                  ›
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <div className={g.entre}>
          <div className={g.texto2}>
            <span className="muted">Viendo como</span>
            <span className="strong">{nav.rolTexto(hogarId)}</span>
          </div>
          <ButtonLink to={RUTAS.selector} variante="outline">
            Cambiar de rol
          </ButtonLink>
        </div>
      </Card>
    </Pagina>
  );
}
