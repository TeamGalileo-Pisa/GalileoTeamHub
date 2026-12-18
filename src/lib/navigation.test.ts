import { describe, expect, it } from "vitest";
import { buildNavigation, type NavAccess } from "./navigation";

const links = (access: NavAccess, options?: { hasOpenApplications?: boolean; hasCfuAccess?: boolean }) =>
  buildNavigation(access, options).flatMap((group) => group.items.map((entry) => entry.to));
const titles = (access: NavAccess) => buildNavigation(access).map((group) => group.title);

describe("buildNavigation", () => {
  it("Team Leader vede tutte le funzioni, divise in sezioni", () => {
    const access = { isAdmin: true, isTeamLeader: true, isMember: false, areas: [] };
    expect(titles(access)).toEqual([
      "Panoramica",
      "Colloqui",
      "Recruitment e adesioni",
      "Amministrazione",
    ]);
    expect(links(access)).toEqual(
      expect.arrayContaining([
        "/admin", "/admin/bacheca", "/notifiche", "/admin/disponibilita", "/admin/calendario", "/admin/sessioni",
        "/admin/votazioni", "/admin/recruitment", "/admin/candidature", "/merchandising", "/magazzino", "/sponsor",
        "/ordini", "/budget", "/admin/aree", "/admin/account", "/admin/legal", "/admin/assistenza",
      ]),
    );
  });

  it("Amministrazione (senza Team Leader) vede anche Merchandising, Magazzino, Ordini, Budget e Sponsor", () => {
    const all = links({ isAdmin: true, isTeamLeader: false, isMember: false, areas: [] });
    for (const shown of ["/merchandising", "/magazzino", "/sponsor", "/ordini", "/budget"]) expect(all).toContain(shown);
  });

  it.each([
    ["Capo Logistica", { isAdmin: false, isMember: false, areas: [{ slug: "logistica" }] }],
    ["membro Logistica", { isAdmin: false, isMember: true, areas: [{ slug: "logistica" }] }],
  ])("%s ha Merchandising, Magazzino, Sponsor e Ordini ma non il Budget", (_name, access) => {
    const all = links(access);
    for (const wanted of ["/merchandising", "/magazzino", "/sponsor", "/ordini"]) expect(all).toContain(wanted);
    expect(all).not.toContain("/budget");
  });

  it.each([
    ["Capo Business", { isAdmin: false, isMember: false, areas: [{ slug: "business" }] }],
    ["membro Business", { isAdmin: false, isMember: true, areas: [{ slug: "business" }] }],
  ])("%s ha Budget e Ordini ma non Sponsor", (_name, access) => {
    const all = links(access);
    expect(all).toContain("/budget");
    expect(all).toContain("/ordini");
    expect(all).not.toContain("/sponsor");
  });

  it("il Merchandising nel menu Business compare per il Capo, non per i membri come voce di gestione", () => {
    expect(links({ isAdmin: false, isMember: false, areas: [{ slug: "business" }] })).toContain("/merchandising");
  });

  it("Form Business: Team Leader, Capo e membri Business; non gli altri Capi Area", () => {
    expect(links({ isAdmin: true, isTeamLeader: true, isMember: false, areas: [] })).toContain("/form-business");
    expect(links({ isAdmin: false, isMember: false, areas: [{ slug: "business" }] })).toContain("/form-business");
    expect(links({ isAdmin: false, isMember: true, areas: [{ slug: "business" }] })).toContain("/form-business");
    expect(links({ isAdmin: false, isMember: false, areas: [{ slug: "rover" }] })).not.toContain("/form-business");
    expect(links({ isAdmin: false, isMember: true, areas: [{ slug: "rover" }] })).not.toContain("/form-business");
  });

  it("un capo area di un'altra area non vede Logistica né Business, ma consulta il Magazzino", () => {
    const all = links({ isAdmin: false, isMember: false, areas: [{ slug: "software" }] });
    for (const hidden of ["/merchandising", "/sponsor", "/ordini", "/budget"]) expect(all).not.toContain(hidden);
    expect(all).toContain("/magazzino");
  });

  it("il Magazzino è visibile a tutti i Capi Area, al Team Leader e all'Amministrazione, non ai membri di altre aree", () => {
    expect(links({ isAdmin: true, isTeamLeader: true, isMember: false, areas: [] })).toContain("/magazzino");
    expect(links({ isAdmin: true, isTeamLeader: false, isMember: false, areas: [] })).toContain("/magazzino");
    expect(links({ isAdmin: false, isMember: false, areas: [{ slug: "business" }] })).toContain("/magazzino");
    expect(links({ isAdmin: false, isMember: true, areas: [{ slug: "software" }] })).not.toContain("/magazzino");
  });

  it("un membro semplice vede Bacheca, Modulo di adesione e Merchandising", () => {
    expect(links({ isAdmin: false, isMember: true, areas: [{ slug: "software" }] })).toEqual([
      "/membri", "/membri/adesione", "/merchandising", "/notifiche",
    ]);
  });

  it("Riunione è visibile a Team Leader, Amministrazione e a tutti i Capi Area, non ai membri semplici", () => {
    expect(links({ isAdmin: true, isTeamLeader: true, isMember: false, areas: [] })).toContain("/riunione");
    expect(links({ isAdmin: true, isTeamLeader: false, isMember: false, areas: [] })).toContain("/riunione");
    expect(links({ isAdmin: false, isMember: false, areas: [{ slug: "software" }] })).toContain("/riunione");
    expect(links({ isAdmin: false, isMember: false, areas: [{ slug: "logistica" }] })).toContain("/riunione");
    expect(links({ isAdmin: false, isMember: true, areas: [{ slug: "software" }] })).not.toContain("/riunione");
  });

  it("le voci non sono mai duplicate e non ci sono sezioni vuote", () => {
    for (const access of [
      { isAdmin: true, isTeamLeader: true, isMember: false, areas: [] },
      { isAdmin: false, isMember: false, areas: [{ slug: "logistica" }, { slug: "business" }] },
    ]) {
      const all = links(access);
      expect(new Set(all).size).toBe(all.length);
      expect(buildNavigation(access).every((group) => group.items.length > 0)).toBe(true);
    }
  });

  it("mostra Candidature solo se ci sono aree con candidature aperte", () => {
    const lead = { isAdmin: false, isMember: false, areas: [{ slug: "software" }] };
    expect(links(lead)).not.toContain("/area/candidature");
    expect(links(lead, { hasOpenApplications: true })).toContain("/area/candidature");
  });
});

describe("voce Statistiche merch", () => {
  it("solo il Team Leader la vede", () => {
    expect(links({ isAdmin: true, isTeamLeader: true, isMember: false, areas: [] })).toContain("/admin/statistiche-merch");
    expect(links({ isAdmin: true, isTeamLeader: false, isMember: false, areas: [] })).not.toContain("/admin/statistiche-merch");
  });
});

describe("voce CFU", () => {
  it("il Team Leader la vede in Amministrazione", () => {
    expect(links({ isAdmin: true, isTeamLeader: true, isMember: false, areas: [] })).toContain("/admin/cfu");
    expect(links({ isAdmin: true, isTeamLeader: false, isMember: false, areas: [] })).not.toContain("/admin/cfu");
  });

  it("il Capo Area la vede solo se la sua area è abilitata", () => {
    const lead = { isAdmin: false, isMember: false, areas: [{ slug: "mobility" }] };
    expect(links(lead)).not.toContain("/area/cfu");
    expect(links(lead, { hasCfuAccess: true })).toContain("/area/cfu");
  });
});
