"""
seed_knowledge.py
Seeds the ChromaDB vector store with representative chunks from 6 major Indian legal acts.
Each act has at least 5 meaningful chunks with text, source, section, and metadata.
"""

import os
import sys
import uuid

# Add parent directory to path so models/rag can be imported
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


LEGAL_CHUNKS = [
    # ─────────────────────────────────────────────────────────────────────────
    # 1. Consumer Protection Act, 2019
    # ─────────────────────────────────────────────────────────────────────────
    {
        "id": str(uuid.uuid4()),
        "text": (
            "The Consumer Protection Act, 2019 establishes a comprehensive framework to protect "
            "the interests of consumers and ensure timely and effective administration and settlement "
            "of consumer disputes. It applies to all goods and services purchased online or offline, "
            "public utilities, and telecom services. The Act covers unfair trade practices, "
            "misleading advertisements, and defective goods or deficient services."
        ),
        "source": "Consumer Protection Act, 2019",
        "section": "Section 2 – Definitions",
        "domain": "Consumer Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Under Section 35 of the Consumer Protection Act, 2019, a consumer complaint can be "
            "filed before the District Consumer Disputes Redressal Commission for goods/services "
            "valued up to Rs. 1 crore. The complainant must file the complaint within two years "
            "from the date on which the cause of action arose. The Commission may admit or reject "
            "the complaint after giving the opposite party a reasonable opportunity of being heard."
        ),
        "source": "Consumer Protection Act, 2019",
        "section": "Section 35 – Manner in which complaint shall be made",
        "domain": "Consumer Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 47 of the Consumer Protection Act, 2019 grants the State Consumer Disputes "
            "Redressal Commission jurisdiction to entertain complaints where the value of goods or "
            "services and compensation claimed exceeds Rs. 1 crore but does not exceed Rs. 10 crore. "
            "Appeals from the District Commission lie before the State Commission within 45 days "
            "of the order, with provision for condonation of delay on showing sufficient cause."
        ),
        "source": "Consumer Protection Act, 2019",
        "section": "Section 47 – Jurisdiction of State Commission",
        "domain": "Consumer Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 58 of the Consumer Protection Act, 2019 grants the National Consumer Disputes "
            "Redressal Commission jurisdiction for complaints where the value exceeds Rs. 10 crore. "
            "The National Commission also has the power to call for records and pass appropriate "
            "orders in any consumer dispute involving a question of law of general importance. "
            "Its orders are binding on State Commissions and District Commissions."
        ),
        "source": "Consumer Protection Act, 2019",
        "section": "Section 58 – Jurisdiction of National Commission",
        "domain": "Consumer Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 69 of the Consumer Protection Act, 2019 provides for product liability — "
            "a product manufacturer, product service provider, or product seller shall be liable "
            "in a product liability action if the product contains a manufacturing defect, is "
            "defective in design, has a deviation from manufacturing specifications, does not "
            "conform to express warranty, or fails to contain adequate instructions for correct use."
        ),
        "source": "Consumer Protection Act, 2019",
        "section": "Section 69 – Liability of product manufacturer",
        "domain": "Consumer Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "E-commerce entities under the Consumer Protection (E-Commerce) Rules, 2020 are required "
            "to provide accurate information about sellers, goods, and services. They must establish "
            "a grievance redressal mechanism and appoint a nodal officer. Misleading advertisements, "
            "flash sales intended to defraud consumers, and manipulation of search results are "
            "specifically prohibited. Consumers can file complaints through the National Consumer "
            "Helpline portal (consumerhelpline.gov.in) or the e-Daakhil portal."
        ),
        "source": "Consumer Protection Act, 2019",
        "section": "E-Commerce Rules, 2020",
        "domain": "Consumer Law",
    },

    # ─────────────────────────────────────────────────────────────────────────
    # 2. Indian Penal Code (IPC), 1860
    # ─────────────────────────────────────────────────────────────────────────
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 302 of the Indian Penal Code (IPC), 1860 defines punishment for murder. "
            "Whoever commits murder shall be punished with death, or imprisonment for life, "
            "and shall also be liable to fine. Murder is distinguished from culpable homicide "
            "not amounting to murder under Section 300, which provides specific exceptions "
            "including grave and sudden provocation, the right of private defence, and acts "
            "done in the exercise of public justice."
        ),
        "source": "Indian Penal Code (IPC), 1860",
        "section": "Section 302 – Punishment for murder",
        "domain": "Criminal Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 420 IPC deals with cheating and dishonestly inducing delivery of property. "
            "Whoever cheats and thereby dishonestly induces the person deceived to deliver any "
            "property to any person, or to make, alter, or destroy the whole or any part of a "
            "valuable security, shall be punished with imprisonment of either description for "
            "a term which may extend to seven years, and shall also be liable to fine. "
            "This section is commonly invoked in fraud, online scams, and business disputes."
        ),
        "source": "Indian Penal Code (IPC), 1860",
        "section": "Section 420 – Cheating and dishonestly inducing delivery of property",
        "domain": "Criminal Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 498A IPC was inserted in 1983 to protect married women from cruelty by "
            "husbands or relatives. 'Cruelty' includes wilful conduct likely to drive a woman "
            "to suicide or cause grave injury, or harassment to coerce her or her relatives to "
            "meet any unlawful demand for property or dowry. The offence is cognizable, "
            "non-bailable, and non-compoundable. Punishment: imprisonment up to 3 years and fine."
        ),
        "source": "Indian Penal Code (IPC), 1860",
        "section": "Section 498A – Husband or relative of husband of a woman subjecting her to cruelty",
        "domain": "Criminal Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 376 IPC prescribes punishment for rape. The minimum sentence is rigorous "
            "imprisonment of 10 years, extendable to life imprisonment or death in aggravated "
            "cases (Section 376A – death resulting from rape; Section 376AB – rape on child "
            "under 12 years). The 2013 Criminal Law Amendment significantly expanded the "
            "definition of rape and enhanced punishments. Consent obtained under fear, "
            "fraud, or intoxication is invalid in law."
        ),
        "source": "Indian Penal Code (IPC), 1860",
        "section": "Section 376 – Punishment for rape",
        "domain": "Criminal Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 304B IPC covers dowry death — where death of a woman is caused by burns, "
            "bodily injury, or occurs under suspicious circumstances within seven years of "
            "marriage, and it is shown that she was subjected to cruelty or harassment by "
            "husband or his relatives in connection with demands for dowry, it shall be "
            "deemed 'dowry death'. The accused is presumed guilty and must prove innocence. "
            "Minimum punishment is seven years' rigorous imprisonment, extendable to life."
        ),
        "source": "Indian Penal Code (IPC), 1860",
        "section": "Section 304B – Dowry death",
        "domain": "Criminal Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "The First Information Report (FIR) is the formal complaint registered at a police "
            "station. Under Section 154 CrPC, if the police refuse to register an FIR for a "
            "cognizable offence, the aggrieved person can approach the Superintendent of Police. "
            "Under Section 156(3) CrPC, a Magistrate can direct the police to register an FIR "
            "and investigate. An FIR can also be registered online (e-FIR) in many states. "
            "Delay in filing FIR must be satisfactorily explained in court."
        ),
        "source": "Indian Penal Code (IPC), 1860",
        "section": "FIR and Cognizable Offences",
        "domain": "Criminal Law",
    },

    # ─────────────────────────────────────────────────────────────────────────
    # 3. Right to Information Act, 2005
    # ─────────────────────────────────────────────────────────────────────────
    {
        "id": str(uuid.uuid4()),
        "text": (
            "The Right to Information Act, 2005 gives every citizen the right to request "
            "information from any public authority. Section 2(h) defines 'public authority' "
            "broadly to include government bodies, entities substantially financed by government, "
            "NGOs substantially financed by the government, and bodies created under the Constitution "
            "or any law. The Act aims to promote transparency and accountability in the working "
            "of every public authority."
        ),
        "source": "Right to Information Act, 2005",
        "section": "Section 2 – Definitions",
        "domain": "RTI",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 6 of the RTI Act, 2005 prescribes the procedure for filing an RTI application. "
            "A citizen must submit a written or electronic request to the Public Information Officer "
            "(PIO) of the concerned public authority with a fee of Rs. 10 (waived for BPL cardholders). "
            "No reason is required for seeking information. The PIO must provide information within "
            "30 days (48 hours if life or liberty is involved). Applications may be filed in Hindi, "
            "English, or official language of the area."
        ),
        "source": "Right to Information Act, 2005",
        "section": "Section 6 – Request for obtaining information",
        "domain": "RTI",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 7 of the RTI Act requires the PIO to provide information within 30 days. "
            "If information is not provided or denied, the applicant can file a First Appeal to "
            "the Appellate Authority within 30 days. If dissatisfied, a Second Appeal lies before "
            "the Central/State Information Commission within 90 days. "
            "Section 19 governs the appeals procedure. Information Commissioners can impose "
            "penalties of up to Rs. 25,000 on erring PIOs and recommend disciplinary action."
        ),
        "source": "Right to Information Act, 2005",
        "section": "Section 7 & 19 – Disposal of request and Appeals",
        "domain": "RTI",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 8 of the RTI Act lists exemptions from disclosure. Exempt categories include: "
            "information affecting sovereignty and integrity of India, Cabinet papers, trade secrets, "
            "personal information with no public interest justification, information held in "
            "fiduciary capacity, and information that would impede investigation or prosecution. "
            "However, Section 8(2) provides that even exempt information must be disclosed if "
            "public interest outweighs the harm from disclosure (public interest override)."
        ),
        "source": "Right to Information Act, 2005",
        "section": "Section 8 – Exemption from disclosure of information",
        "domain": "RTI",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 4 of the RTI Act mandates pro-active (suo motu) disclosure by all public "
            "authorities. Every public authority must publish 17 categories of information including "
            "its functions, powers, duties, procedures, budget, subsidies, recipients of benefits, "
            "and details of consultations. Information must be updated annually and published on "
            "the official website. This provision reduces the need for citizens to individually "
            "file RTI applications for commonly sought information."
        ),
        "source": "Right to Information Act, 2005",
        "section": "Section 4 – Obligation of public authorities",
        "domain": "RTI",
    },

    # ─────────────────────────────────────────────────────────────────────────
    # 4. Code of Criminal Procedure (CrPC)
    # ─────────────────────────────────────────────────────────────────────────
    {
        "id": str(uuid.uuid4()),
        "text": (
            "The Code of Criminal Procedure (CrPC), 1973 is the procedural law governing criminal "
            "trials in India. Section 41 provides for when police may arrest without a warrant — "
            "for cognizable offences. The 2009 amendment added Section 41A requiring police to issue "
            "a notice to appear before making an arrest in cases where imprisonment may not exceed "
            "seven years. Arrested persons must be informed of the grounds of arrest and right to "
            "bail (Section 50)."
        ),
        "source": "Code of Criminal Procedure (CrPC)",
        "section": "Section 41 – When police may arrest without warrant",
        "domain": "Criminal Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 154 CrPC requires every information relating to commission of a cognizable "
            "offence to be recorded in writing by the officer-in-charge of a police station. "
            "A copy of the FIR must be given free of charge to the informant. If police refuse, "
            "Section 154(3) allows the aggrieved person to send the substance to the Superintendent "
            "of Police by post. Section 173 requires police to submit the final report (charge sheet) "
            "to the Magistrate on completion of investigation."
        ),
        "source": "Code of Criminal Procedure (CrPC)",
        "section": "Section 154 – Information in cognizable cases (FIR)",
        "domain": "Criminal Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 161 CrPC empowers police to examine any person supposed to be acquainted "
            "with the facts and circumstances of the case. Statements recorded under this section "
            "are not admissible as substantive evidence but can be used to contradict the witness. "
            "Section 164 CrPC allows the Magistrate to record confessions and statements. "
            "A confession recorded by a Magistrate after warning the accused is admissible in evidence."
        ),
        "source": "Code of Criminal Procedure (CrPC)",
        "section": "Section 161 & 164 – Examination of witnesses and confession",
        "domain": "Criminal Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 437 and Section 439 CrPC govern bail in non-bailable offences. "
            "A Magistrate may grant bail for non-bailable offences except when there are "
            "reasonable grounds to believe the accused is guilty of an offence punishable with "
            "death or life imprisonment. The Sessions Court (Section 439) has wider discretion "
            "in granting bail. Anticipatory bail under Section 438 CrPC protects individuals "
            "apprehending arrest from the Sessions Court or High Court."
        ),
        "source": "Code of Criminal Procedure (CrPC)",
        "section": "Section 437/438/439 – Bail provisions",
        "domain": "Criminal Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 482 CrPC preserves the inherent powers of the High Court to make such "
            "orders as may be necessary to give effect to any order under the Code, to prevent "
            "abuse of the process of any Court, or otherwise to secure the ends of justice. "
            "This section is commonly used to quash FIRs, stay proceedings, and grant protection "
            "from arrest. The Supreme Court has held this power should be exercised sparingly, "
            "in rarest of rare cases, and cannot be used to stifle legitimate prosecution."
        ),
        "source": "Code of Criminal Procedure (CrPC)",
        "section": "Section 482 – Saving of inherent powers of High Court",
        "domain": "Criminal Law",
    },

    # ─────────────────────────────────────────────────────────────────────────
    # 5. Hindu Marriage Act, 1955
    # ─────────────────────────────────────────────────────────────────────────
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 5 of the Hindu Marriage Act, 1955 lays down conditions for a valid Hindu "
            "marriage. The parties must be Hindus, neither must have a spouse living at the time "
            "of the marriage, neither must be of unsound mind or incapable of giving valid consent, "
            "the bridegroom must be at least 21 years and the bride at least 18 years of age, "
            "and the parties must not be within prohibited degrees of relationship unless custom permits."
        ),
        "source": "Hindu Marriage Act, 1955",
        "section": "Section 5 – Conditions for a Hindu marriage",
        "domain": "Family Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 13 of the Hindu Marriage Act, 1955 provides grounds for divorce. "
            "A petition for divorce may be presented by either spouse on grounds of: adultery, "
            "cruelty, desertion for 2+ years, conversion to another religion, unsoundness of mind, "
            "leprosy, venereal disease, renunciation of world, or civil death (7+ years not heard of). "
            "Section 13B provides for divorce by mutual consent after at least 1 year of separation "
            "with a mandatory 6-month cooling-off period (though courts may waive this period)."
        ),
        "source": "Hindu Marriage Act, 1955",
        "section": "Section 13 – Divorce",
        "domain": "Family Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 24 of the Hindu Marriage Act, 1955 provides for maintenance pendente lite "
            "and expenses of proceedings. Either spouse may apply for monthly expenses and "
            "maintenance from the date of application until disposal of the case. The court "
            "considers the income and property of both parties. Section 25 provides for permanent "
            "alimony and maintenance after passing of the final decree, payable as a gross sum "
            "or monthly/periodical sum."
        ),
        "source": "Hindu Marriage Act, 1955",
        "section": "Section 24 & 25 – Maintenance and alimony",
        "domain": "Family Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 26 of the Hindu Marriage Act, 1955 empowers courts to make orders relating "
            "to the custody, maintenance, and education of minor children in any proceeding under "
            "the Act. The paramount consideration is the welfare of the child. Courts have held "
            "that neither parent has an absolute right to custody — it is always in the best "
            "interest of the child. Visitation rights are typically granted to the non-custodial "
            "parent unless there are specific concerns about the child's wellbeing."
        ),
        "source": "Hindu Marriage Act, 1955",
        "section": "Section 26 – Custody of children",
        "domain": "Family Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 11 of the Hindu Marriage Act declares void marriages in violation of clauses "
            "(i), (iv), and (v) of Section 5 — i.e., bigamous marriages, marriages within "
            "prohibited degrees, and marriages between sapindas. Section 12 provides for voidable "
            "marriages that can be annulled — including those where consent was obtained by force "
            "or fraud, or where one party was pregnant by someone else at the time of marriage. "
            "A voidable marriage remains valid until a decree of nullity is obtained."
        ),
        "source": "Hindu Marriage Act, 1955",
        "section": "Section 11 & 12 – Void and voidable marriages",
        "domain": "Family Law",
    },

    # ─────────────────────────────────────────────────────────────────────────
    # 6. Transfer of Property Act, 1882
    # ─────────────────────────────────────────────────────────────────────────
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 5 of the Transfer of Property Act, 1882 defines 'transfer of property' as "
            "an act by which a living person conveys property, in present or in future, to one "
            "or more other living persons, or to himself, or to himself and one or more other "
            "living persons. 'Living person' includes a company or association or body of "
            "individuals, whether incorporated or not. Transfer includes sale, mortgage, lease, "
            "exchange, gift, and actionable claims."
        ),
        "source": "Transfer of Property Act, 1882",
        "section": "Section 5 – Transfer of property defined",
        "domain": "Property Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 54 of the Transfer of Property Act, 1882 defines 'sale' as a transfer of "
            "ownership in exchange for a price paid or promised. For tangible immovable property "
            "valued Rs. 100 or more, sale can only be made by a registered instrument. "
            "Section 55 details the rights and liabilities of buyer and seller — the seller must "
            "disclose material defects, deliver title deeds, and the buyer must pay the price. "
            "An unregistered sale deed has no legal validity for immovable property."
        ),
        "source": "Transfer of Property Act, 1882",
        "section": "Section 54 – Sale defined",
        "domain": "Property Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 105 of the Transfer of Property Act, 1882 defines a 'lease' as a transfer "
            "of a right to enjoy immovable property for a certain time or in perpetuity, in "
            "consideration of price paid or promised, or of money, share of crops, service, "
            "or any other thing of value. Leases for more than one year must be registered. "
            "Section 108 details the rights and duties of the lessor and lessee including "
            "repair obligations, sub-letting rights, and surrender of possession."
        ),
        "source": "Transfer of Property Act, 1882",
        "section": "Section 105 – Lease defined",
        "domain": "Property Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 58 of the Transfer of Property Act, 1882 defines mortgage as the transfer "
            "of an interest in specific immovable property for the purpose of securing the payment "
            "of money advanced or to be advanced by way of loan. Six types of mortgages are "
            "recognised: simple mortgage, mortgage by conditional sale, usufructuary mortgage, "
            "English mortgage, mortgage by deposit of title deeds (equitable mortgage), and "
            "anomalous mortgage. A mortgage of immovable property above Rs. 100 must be registered."
        ),
        "source": "Transfer of Property Act, 1882",
        "section": "Section 58 – Mortgage defined",
        "domain": "Property Law",
    },
    {
        "id": str(uuid.uuid4()),
        "text": (
            "Section 118 of the Transfer of Property Act, 1882 defines 'exchange' as a mutual "
            "transfer of ownership of one thing for ownership of another between two persons. "
            "Neither thing nor both things need be money. Stamp duty on exchange deeds is levied "
            "on the higher value property. Section 122 defines 'gift' as the transfer of certain "
            "existing movable or immovable property made voluntarily and without consideration. "
            "A gift of immovable property must be by a registered instrument signed by the donor."
        ),
        "source": "Transfer of Property Act, 1882",
        "section": "Section 118 & 122 – Exchange and Gift",
        "domain": "Property Law",
    },
]


def seed_knowledge():
    """Seed all legal chunks into ChromaDB."""
    import chromadb
    from chromadb.utils.embedding_functions import SentenceTransformerEmbeddingFunction

    print("📚 Seeding legal knowledge base into ChromaDB...")
    print("   Loading sentence-transformers model (all-MiniLM-L6-v2)...")

    data_dir = os.path.join(os.path.dirname(__file__), "..", "..", "data", "chroma_db")
    os.makedirs(data_dir, exist_ok=True)

    embedding_fn = SentenceTransformerEmbeddingFunction(model_name="all-MiniLM-L6-v2")
    client = chromadb.PersistentClient(path=data_dir)

    # Drop existing collection to avoid duplicates on re-seed
    try:
        client.delete_collection("legal_docs")
        print("   Cleared existing 'legal_docs' collection.")
    except Exception:
        pass

    collection = client.create_collection(
        name="legal_docs",
        embedding_function=embedding_fn,
    )

    # Batch insert all chunks
    ids = [c["id"] for c in LEGAL_CHUNKS]
    texts = [c["text"] for c in LEGAL_CHUNKS]
    metadatas = [
        {
            "source": c["source"],
            "section": c["section"],
            "domain": c["domain"],
        }
        for c in LEGAL_CHUNKS
    ]

    collection.add(
        ids=ids,
        documents=texts,
        metadatas=metadatas,
    )

    print(f"   ✅ Inserted {len(LEGAL_CHUNKS)} legal chunks across 6 acts.")
    print(f"   Acts: Consumer Protection, IPC, RTI, CrPC, Hindu Marriage Act, Transfer of Property Act")


if __name__ == "__main__":
    seed_knowledge()
