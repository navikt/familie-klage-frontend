import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { Fagsystem } from '../../../../App/typer/fagsak';
import { render } from '../../../../lib/testrender';
import { lagBehandling } from '../../../../testdata/behandlingTestdata';
import type { Hjemmel } from '../hjemmel';
import type { IVurdering } from '../vurderingValg';
import { VedtakValg } from '../vurderingValg';
import { VurderingRedigeringsmodus } from './VurderingRedigeringsmodus';

const { lagreVurdering, lagreVurderingOgOppdaterSteg } = vi.hoisted(() => ({
    lagreVurdering: vi.fn(),
    lagreVurderingOgOppdaterSteg: vi.fn(),
}));

vi.mock('../../../../App/context/AppContext', () => ({
    useApp: () => ({ nullstillIkkePersisterteKomponenter: vi.fn(), settIkkePersistertKomponent: vi.fn() }),
}));

vi.mock('../../../../App/context/BehandlingContext', () => ({
    useBehandling: () => ({ hentBehandling: { rerun: vi.fn() }, hentBehandlingshistorikk: { rerun: vi.fn() } }),
}));

vi.mock('../../../../App/hooks/useHentVurderinger', () => ({
    useHentVurderinger: () => ({ lagreVurdering, lagreVurderingOgOppdaterSteg, melding: undefined }),
}));

const behandling = lagBehandling({ fagsystem: Fagsystem.BA });

const lagretVurdering: IVurdering = {
    behandlingId: behandling.id,
    vedtak: VedtakValg.OPPRETTHOLD_VEDTAK,
    hjemmel: 'BT_TO' as Hjemmel,
    dokumentasjonOgUtredning: 'Dokumentasjon',
    spørsmåletISaken: 'Spørsmål',
    aktuelleRettskilder: 'Rettskilder',
    klagersAnførsler: 'Anførsler',
    vurderingAvKlagen: 'Vurdering',
};

function renderVurderingRedigeringsmodus(vurdering: IVurdering | null) {
    return render(
        <MemoryRouter>
            <VurderingRedigeringsmodus behandling={behandling} vurdering={vurdering} />
        </MemoryRouter>
    );
}

describe('VurderingRedigeringsmodus', () => {
    beforeEach(() => {
        lagreVurdering.mockReset();
        lagreVurderingOgOppdaterSteg.mockReset();
        lagreVurderingOgOppdaterSteg.mockImplementation((vurdering: IVurdering) =>
            Promise.resolve({ status: 'SUKSESS', data: vurdering })
        );
    });

    test('skal sende inn lagret vurdering uten valideringsfeil', async () => {
        // Arrange
        const { screen, user } = renderVurderingRedigeringsmodus(lagretVurdering);

        // Act
        await user.click(screen.getByRole('button', { name: 'Lagre vurdering og fortsett' }));

        // Assert
        expect(screen.queryByText(/er påkrevd/)).not.toBeInTheDocument();
        expect(lagreVurderingOgOppdaterSteg).toHaveBeenCalledWith(lagretVurdering);
    });

    test('skal nullstille feltene når saksbehandler endrer vedtak', async () => {
        // Arrange
        const { screen, user } = renderVurderingRedigeringsmodus(lagretVurdering);
        const vedtak = screen.getByRole('combobox', { name: 'Vedtak' });

        // Act
        await user.selectOptions(vedtak, 'Omgjør vedtak');
        await user.selectOptions(vedtak, 'Oppretthold vedtak');

        // Assert
        expect(screen.getByRole('combobox', { name: 'Hjemmel' })).toHaveValue('');
        expect(screen.getByRole('textbox', { name: 'Klagers anførsler' })).toHaveValue('');
        expect(screen.getByRole('textbox', { name: 'Vurdering av klagen' })).toHaveValue('');
    });
});
