#!/usr/bin/env python3
"""Write datasets/bills/blgc-irr.json — the operative articles of the
Implementing Rules and Regulations of the Bangsamoro Local Governance Code of
2023, promulgated 30 September 2025 by the Ministry of the Interior and Local
Government.

The IRR is 696 Articles. It is a companion to datasets/bills/blgc.json and not
a replacement for it: the Code says what the rule is, the IRR says how it is
done — who files the petition, on what form, within how many days, against
which table of rates. That procedural half is most of what a person actually
asks, and none of it is in the Code.

Two numbering systems run side by side and do not line up. Code Section 424 and
IRR Article 45 are the same subject; the Article number is never the Section
number. Every row here is titled as an Article so the assistant cites it as
one.

Fields are the Code script's, less `book` — the IRR is organized in Rules, and
the Rule number is in `rule_no` for the record:

  rule    the article as a rule, with its figures written in. The assistant
          quotes this and may not state a figure that was not in it.
  terms   the words a question uses that the IRR does not — cedula, amilyar,
          barangay captain, kagawad, sangguniang kabataan.

An article that only repeats its Code section verbatim is left out; what is
here either adds a procedure, a deadline, a table, or covers ground the Code
rows do not reach.

    python3 datasets/bills/scripts/build_blgc_irr.py
"""
import json, pathlib

ARTICLES = []

def A(n, heading, rule_no, rule, terms=''):
    ARTICLES.append({'n': n, 'heading': heading, 'ruleNo': rule_no,
                     'rule': ' '.join(rule.split()), 'terms': ' '.join(terms.split())})

# ------------------------------------------------- general provisions ----
A('1', 'Title of these Rules', 'I',
  'These Rules are known and cited as the Rules and Regulations Implementing '
  'the Bangsamoro Local Governance Code of 2023 (Bangsamoro Autonomy Act No. '
  '49). They were promulgated on 30 September 2025 (8 Rabi Al-Awwal 1447 AH), '
  'signed by the Chief Minister as concurrent Minister of the Interior and '
  'Local Government, and run to 696 Articles. Under art. 696 they take effect '
  '15 days after publication in the Bangsamoro Gazette.',
  'irr implementing rules regulations what is the irr when promulgated 2025 milg '
  'effectivity')

A('2', 'Scope of these Rules', 'I',
  'The Rules apply to all provinces, cities, municipalities and barangays, and '
  'to such other political subdivisions as may be created by law, and to the '
  'officials, ministries, offices, agencies and other government '
  'instrumentalities, including government-owned and -controlled corporations, '
  'within the Bangsamoro Autonomous Region in Muslim Mindanao, to the extent '
  'provided in the Code.',
  'who does the irr cover apply scope')

A('8', 'Rules of interpretation', 'I',
  'A provision on a power of a constituent local government unit is liberally '
  'interpreted in its favour; in case of doubt the question is resolved in '
  'favour of devolution of powers and of the lower local government unit. In '
  'case of doubt, a tax ordinance or revenue measure is construed strictly '
  'against the LGU that enacted it and liberally in favour of the taxpayer, '
  'while a tax exemption, incentive or relief is construed strictly against the '
  'person claiming it. The general welfare provisions are liberally interpreted '
  'to give constituent LGUs more powers. Where no legal provision or '
  'jurisprudence applies to a controversy under the Code, the customs and '
  'traditions of the place where it arises may be resorted to.',
  'how to read interpret doubt ambiguous favor taxpayer customs traditions')

# ------------------------------------------------ creating a barangay ----
A('11', 'Beginning of corporate existence', 'II',
  'A newly created local government unit begins its corporate existence on the '
  'election and qualification of its chief executive and a majority of the '
  'members of its sanggunian, or on their appointment by the Chief Minister, '
  'unless another time is fixed by the law or ordinance creating it.',
  'when does a new lgu start exist begin corporate existence')

A('16', 'Requirements for creating a barangay', 'III',
  'A barangay may not be created unless it has: a population of at least 2,000 '
  'inhabitants certified by the Philippine Statistics Authority, without '
  'reducing the original barangay or barangays below that minimum; a land area '
  'that is contiguous unless it comprises 2 or more islands, identified by '
  'metes and bounds or by more or less permanent natural boundaries; and a '
  'donated lot of at least 1,500 square meters for a permanent government '
  'center such as the barangay hall, health center, daycare center and '
  'multi-purpose hall. The technical description of the donated lot is '
  'included in the ordinance or law creating the barangay; a lot donated by '
  'someone other than the creating LGU or the Parliament is transferred to the '
  'new barangay by Transfer Certificate of Title and a registered Deed of '
  'Transfer.',
  'how to create make a new barangay requirements population 2000 lot size split')

A('17', 'Filing a petition to create a barangay', 'IV',
  'Interested registered voters residing in the area, or the sanggunian '
  'concerned, may file a petition or resolution with the sangguniang '
  'panlungsod or sangguniang panlalawigan, or with the Parliament. A petition '
  'is a verified petition filed in person by at least 50 registered voters, in '
  '1 original and 4 certified true copies, with copies furnished to all '
  'concerned LGUs. It attaches the technical description of the donated lot '
  'for the permanent government center; a PSA certification of the proposed '
  'barangay\'s population and that its creation will not reduce the original '
  'barangay or barangays below the minimum; and a map of the original barangay '
  'or barangays showing the area to be created, with a technical description '
  'certified by MENRE assisted by the city or municipal assessor. A bill in '
  'the Parliament carries the same documents (see also art. 18).',
  'who files petition create barangay 50 voters where to file what goes in a '
  'petition contents requirements documents attachments')

A('20', 'Plebiscite on the creation of a barangay', 'IV',
  'The Bangsamoro Electoral Office of the COMELEC conducts the plebiscite '
  'within 120 days of the effectivity of the ordinance or law creating the '
  'barangay, unless that ordinance or law fixes another date, and the creation '
  'must be approved by a majority of the votes cast. No creation, division, '
  'merger, abolition or substantial alteration of boundaries of an LGU takes '
  'effect without that approval in the political units directly affected, and '
  'for a barangay the BEO may run an information campaign at least 10 days '
  'before the vote (see also art. 14). The plebiscite costs are borne by the '
  'petitioning sanggunian or the Parliament (art. 19).',
  'plebiscite vote referendum how long 120 days comelec beo merge abolish')

A('22', 'Submission of the plebiscite result', 'IV',
  'Within 7 days after the plebiscite, the city or municipality concerned '
  'submits the Certificates of Canvass of Votes Cast, the Statement of '
  'Affirmative and Negative Votes and Abstentions cast in every voting center, '
  'and the provincial or city ordinance creating the barangay to the MILG, for '
  'inclusion in the Official Masterlist of Barangays.',
  'result canvass return seven days after plebiscite masterlist')

A('24', 'Creation of tribal barangays', 'IV',
  'Tribal barangays may be created by an act of the Parliament or an ordinance '
  'of the sangguniang panlalawigan in communities of non-Moro indigenous '
  'peoples who are a minority in their municipality or city but are natives '
  'of it, even without meeting the usual requirements, provided the area is '
  'contiguous and the NMIPs form the predominant population there. A tribal '
  'barangay has the same governance structure as other barangays unless a law '
  'of the Parliament provides otherwise. Until it qualifies for the NTA, it is '
  'funded by the Bangsamoro Government or by the provincial government, '
  'depending on which created it (art. 25).',
  'tribal barangay indigenous ip nmip smaller population exemption')

A('27', 'Powers, functions, services and facilities of a barangay', 'IV',
  'Besides its existing functions, a barangay provides the basic services and '
  'facilities devolved to it on agriculture; health; social services; '
  'environmental services; infrastructure, public works and local facilities; '
  'disaster risk reduction and management; public order; education, '
  'information and sports; trade, investments and industry; tourism; labour and '
  'employment; transportation and communications; cooperatives and social '
  'enterprises; human rights; and culture and the arts. These include helping '
  'distribute planting materials, farm produce collection and buying stations '
  '(bagsakan), maintaining and operating barangay health stations and engaging '
  'Barangay Health Workers, operating Child Development Centers, solid waste '
  'collection and materials recovery facilities, barangay roads, foot bridges, '
  'waterworks, multi-purpose halls, pavements, plazas, sports centers and, '
  'where viable, markets, and a library or information and reading center.',
  'what does a barangay do services functions responsibilities duties')

# ------------------------------------------------- barangay officials ----
A('31', 'Barangay officials', 'IV',
  'The elective barangay officials are the punong barangay, 7 members of the '
  'sangguniang barangay and the members of the sangguniang kabataan. The '
  'appointive officials include the barangay secretary, the barangay '
  'treasurer, the lupon tagapamayapa, Child Development Center teachers, '
  'barangay health workers, purok leaders, local farm technicians and community '
  'brigades. A purok is a division of the barangay of at least 20 households. '
  'The barangay may organize barangay tanods and a Barangay Peacekeeping Action '
  'Team, at 1 for every 200 inhabitants but never more than 30, and may create '
  'other positions within the personal services limits of the Code.',
  'kagawad how many barangay captain officials council members composition tanod '
  'bantay limit maximum bpat purok')

A('36', 'Composition of the sangguniang barangay', 'V',
  'The sangguniang barangay is composed of the punong barangay as presiding '
  'officer, the 7 regular sangguniang barangay members elected at large, the '
  'sangguniang kabataan chairperson, and a mandatory IP and/or settler '
  'representative where applicable. A majority of all the members of a '
  'sanggunian who have been elected and qualified, including the sectoral and '
  'ex officio members, is a quorum (see also art. 160).',
  'kagawad sangguniang barangay council quorum who presides ip settler '
  'representative')

A('45', 'Compensation and benefits of barangay officials', 'VI',
  'The punong barangay receives a monthly honorarium of at least ₱5,000 but '
  'not more than the first step of Salary Grade 14 applicable to the income '
  'classification of the city or municipality the barangay belongs to. The '
  'sangguniang barangay members, barangay secretary, barangay treasurer, SK '
  'chairperson and any mandatory IP/settler representative receive at least '
  '₱3,000 a month but not more than the first step of Salary Grade 10 on the '
  'same basis. Barangay tanods, BPAT members, purok leaders, CDC teachers, '
  'barangay health workers, barangay nutrition scholars and local farm '
  'technicians receive at least ₱1,000 a month. Lupon members are paid per '
  'pangkat proceeding attended, but not more than ₱2,000 a month in all. The '
  'sangguniang barangay sets the amounts, paid from barangay funds; where the '
  'MILG finds the funds insufficient, the Bangsamoro Government subsidises '
  'them through the MILG. Barangay officials also get a year-end bonus of at '
  'least ₱1,000, insurance coverage under RA 6942, free medical care under the '
  'Universal Health Care Act, free tuition for dependent children in public or '
  'state colleges and universities, civil service eligibility by years of '
  'service, and, for elective officials, preference in government appointments '
  'after their tenure.',
  'salary sahod honorarium pay allowance how much does a barangay captain kagawad '
  'tanod bhw day care teacher earn bonus benefits insurance philhealth free '
  'hospital tuition scholarship')

# ---------------------------------------- katarungang pambarangay ----
A('50', 'The lupong tagapamayapa in every barangay', 'VII',
  'Every barangay has a lupong tagapamayapa (lupon) composed of the punong '
  'barangay as chairperson and 10 to 20 members, without prejudice to the '
  'participation of religious and traditional leaders, settlers, NMIPs, women, '
  'persons with disability, youth and solo parents. The lupon is constituted '
  'every 3 years. It brings together parties residing in the same city or '
  'municipality for the amicable settlement of disputes (see art. 62).',
  'katarungang pambarangay lupon barangay justice settle dispute reklamo away '
  'how many members')

A('51', 'Who may be a member of the lupon', 'VII',
  'Any person actually residing or working in the barangay, not expressly '
  'disqualified by law, and possessing integrity, impartiality, independence of '
  'mind, a sense of fairness and a reputation for probity may be appointed a '
  'member of the lupon.',
  'who can be a lupon member qualifications residence requirement')

A('52', 'Appointment of the lupon', 'VII',
  'Within the first 15 days of his or her term, the punong barangay prepares a '
  'notice to constitute the lupon naming the proposed members who are willing '
  'to serve, posted in 3 conspicuous places in the barangay for at least 3 '
  'weeks. Within 10 days after the posting, taking any opposition or '
  'recommendation into account, the punong barangay appoints the suitable '
  'members in writing, signed by the punong barangay and attested by the '
  'barangay secretary. The list of members stays posted in 3 conspicuous '
  'places for their whole term. Where most inhabitants belong to indigenous '
  'cultural communities, their traditional systems of settling disputes are '
  'recognized.',
  'how is the lupon formed appointed posting three weeks notice')

A('53', 'Oath and term of lupon members', 'VII',
  'Each lupon member takes an oath or affirmation before the punong barangay '
  'on appointment, and may take it before his or her holy book. A member holds '
  'office until a new lupon is constituted in the third year after the '
  'appointment, unless the term ends sooner by resignation, transfer of '
  'residence or place of work, or withdrawal of the appointment by the punong '
  'barangay with the concurrence of a majority of all the lupon members.',
  'how long lupon member term three years oath')

A('58', 'The pangkat ng tagapagkasundo', 'VII',
  'For each dispute brought before the lupon, a conciliation panel called the '
  'pangkat ng tagapagkasundo is constituted, with 3 members chosen by the '
  'parties from the list of lupon members; if the parties cannot agree, the '
  'members are determined by lots drawn by the lupon chairperson. The 3 elect '
  'a chairperson and a clerk from among themselves; the clerk keeps the '
  'minutes and submits an attested copy to the clerk of the lupon and to the '
  'proper city or municipal court.',
  'pangkat conciliation panel three members how chosen lot')

A('61', 'Legal advice to the lupon', 'VII',
  'The provincial or city legal officer or prosecutor, or the municipal legal '
  'officer, and the Shari\'ah public assistance officers give legal advice on '
  'questions of law to the punong barangay or any lupon or pangkat member '
  'whenever needed in administering the katarungang pambarangay.',
  'legal advice lupon lawyer question of law prosecutor shariah')

A('62', 'Disputes the lupon may not settle', 'VII',
  'The lupon may bring together parties residing in the same city or '
  'municipality to settle all disputes except: where one party is the '
  'government or any of its subdivisions or instrumentalities; where one party '
  'is a public officer or employee and the dispute relates to official '
  'functions; offences punishable by imprisonment of more than 1 year or a fine '
  'of more than ₱5,000; offences with no private offended party; real property '
  'in different cities or municipalities, unless the parties agree to submit '
  'to a lupon; parties residing in barangays of different cities or '
  'municipalities, unless the barangays adjoin and the parties agree; '
  'complaints by or against corporations, partnerships or juridical entities; '
  'disputes under the Comprehensive Agrarian Reform Law; labour disputes; '
  'actions to annul a judgment on a compromise; violence against women and '
  'their children and related matters such as support, custody, visitation and '
  'protection orders; the civil status of persons, the validity, nullity or '
  'annulment of a marriage, and legal separation; future support; the '
  'jurisdiction of courts; future legitime; and other disputes the Parliament '
  'may determine. A court may refer a non-criminal case outside the lupon\'s '
  'authority to the lupon at any time before trial. For when parties may go '
  'directly to court, see art. 67.',
  'exceptions when can i go straight to court skip the barangay not covered vawc '
  'annulment')

A('63', 'No collection of money for lupon services', 'VII',
  'No money or its equivalent may be collected from the complainant or the '
  'respondent for the services of the lupon or barangay officials, except a '
  'minimal filing fee on filing the complaint as provided by a barangay '
  'ordinance; a complaint is initiated upon payment of the appropriate filing '
  'fee (art. 65). A barangay official or lupon member who collects any other '
  'amount is liable to reprimand, suspension or removal from office after due '
  'process. The funds needed for the katarungang pambarangay are provided in '
  'the annual budget of the city or municipality concerned (art. 79).',
  'how much does it cost to file at the barangay free bayad fee filing fee')

A('64', 'Venue', 'VII',
  'A dispute between residents of the same barangay is brought before the '
  'lupon of that barangay. A dispute between residents of different barangays '
  'in the same city or municipality is brought in the barangay where the '
  'respondent, or any of the respondents, actually resides, at the '
  'complainant\'s election. A dispute involving real property or an interest '
  'in it is brought in the barangay where the property, or its larger portion, '
  'is located. A dispute arising at the workplace where the parties are '
  'employed or the institution where they study is brought in the barangay '
  'where it is located. Objections to venue must be raised in the mediation '
  'before the punong barangay, or they are waived.',
  'which barangay do i file in venue where to complain different barangay')

A('65', 'Procedure for amicable settlement', 'VII',
  'Upon payment of the appropriate filing fee, anyone with a cause of action '
  'within the lupon\'s authority may complain orally or in writing to the '
  'lupon chairperson, who within the next working day summons the respondent, '
  'with notice to the complainant, for them and their witnesses to appear for '
  'mediation. If mediation fails within 15 days of the first meeting of the '
  'parties, the chairperson sets a date to constitute the pangkat. The pangkat '
  'convenes not later than 3 days after its constitution, on the day and hour '
  'set by the lupon chairperson, may summon parties and witnesses, and must '
  'reach a settlement within 15 days of convening, extendible at its '
  'discretion for another period of not more than 15 days, except in clearly '
  'meritorious cases. Prescriptive periods are interrupted when the complaint '
  'is filed with the punong barangay and resume when the complainant receives '
  'the certificate of repudiation or the certification to file action, but '
  'the interruption may not exceed 60 days from the filing.',
  'how to file a complaint reklamo summon next working day how long does '
  'mediation take 15 days punong barangay pangkat extension conciliation hearing '
  'prescription deadline to file case interrupted 60 days time limit')

A('66', 'Form of settlement', 'VII',
  'Every amicable settlement is in writing, in a language or dialect known to '
  'the parties, signed by them and attested by the lupon chairperson or the '
  'pangkat. Where the parties do not use the same language or dialect, it is '
  'written in the language or dialect known to them. Parties may also agree in '
  'writing at any stage to abide by an arbitration award, which is likewise in '
  'writing (see also art. 68).',
  'kasunduan written agreement settlement signed language arbitration award')

A('67', 'Barangay conciliation before going to court', 'VII',
  'No complaint, petition, action or proceeding on a matter within the '
  'lupon\'s authority may be filed directly in court or any other government '
  'office unless the parties have confronted each other before the lupon '
  'chairperson or the pangkat and no settlement was reached, as certified by '
  'the lupon or pangkat secretary and attested by the chairperson, or unless '
  'the settlement has been repudiated. The parties may go directly to court '
  'where the accused is detained; where a person is deprived of liberty '
  'calling for habeas corpus; where the action is coupled with provisional '
  'remedies such as preliminary injunction, attachment, delivery of personal '
  'property or support pendente lite; and where the action may otherwise be '
  'barred by the statute of limitations. Disputes between members of '
  'indigenous cultural communities are settled by their customs and '
  'traditions.',
  'do i need to go to the barangay first before filing a case court certificate to '
  'file action')

A('70', 'Appearance of parties in person', 'VII',
  'In all katarungang pambarangay proceedings the parties must appear in person '
  'without the assistance of counsel or representative, except minors and '
  'incompetents, who may be assisted by next of kin who are not lawyers.',
  'can i bring a lawyer abogado attorney representative barangay hearing')

A('72', 'Effect of an amicable settlement', 'VII',
  'An amicable settlement or arbitration award has the force and effect of a '
  'final judgment of a court once 10 days have passed from its date, unless '
  'the settlement has been repudiated or a petition to nullify the award has '
  'been filed in the proper city or municipal court. A compromise in a court '
  'case referred to the lupon is instead submitted to that court and takes '
  'effect as its judgment on approval.',
  'is the kasunduan binding final can it be enforced like a court decision')

A('73', 'Execution of a settlement', 'VII',
  'The amicable settlement or arbitration award may be enforced by execution by '
  'the lupon within 6 months of the date of the settlement. After that, it may '
  'be enforced by action in the appropriate city or municipal court.',
  'enforce implement the kasunduan not followed six months execution court')

A('74', 'Repudiation of a settlement', 'VII',
  'Any party may repudiate a settlement within 10 days of its date by filing '
  'with the lupon chairperson a statement sworn before the chairperson that '
  'consent was vitiated by fraud, violence or intimidation. The repudiation is '
  'sufficient basis for issuing the certification for filing a complaint.',
  'cancel back out of a kasunduan 10 days repudiate fraud forced signed')

# ------------------------------------------- sangguniang kabataan ----
A('80', 'Composition of the sangguniang kabataan', 'VIII',
  'Every barangay has a sangguniang kabataan composed of a chairperson, 7 '
  'members, a secretary and a treasurer. The chairperson and the 7 members are '
  'elected at large by the registered members of the katipunan ng kabataan. '
  'The secretary and treasurer are appointed by the chairperson from among the '
  'SK members, subject to their concurrence.',
  'sk composition how many members seven chairman youth council')

A('82', 'Composition of the katipunan ng kabataan', 'VIII',
  'The katipunan ng kabataan is composed of all Filipino citizens actually '
  'residing in the barangay for at least 6 months who are at least 15 but not '
  'more than 30 years old and are registered in the list of the Bangsamoro '
  'Electoral Office of the COMELEC or in the official barangay list kept by the '
  'barangay secretary.',
  'kk youth who is a member age 15 to 30 sk katipunan')

A('86', 'Powers and functions of the sangguniang kabataan', 'VIII',
  'With the concurrence of the katipunan ng kabataan, the SK formulates within '
  '3 months of taking office a 3-year rolling Comprehensive Barangay Youth '
  'Development Plan, the basis of the annual barangay youth investment '
  'program. It approves the annual budget before the next fiscal year, '
  'promulgates resolutions, initiates youth programs with government and '
  'private partners, holds fund-raising activities whose tax-exempt proceeds '
  'accrue to the SK general fund, creates committees, and submits annual and '
  'end-of-term accomplishment and financial reports to the sangguniang '
  'barangay. Within 60 days of taking office it adopts its internal rules, '
  'appoints its secretary and treasurer, and sets its meeting schedule; the SK '
  'chairperson delivers a State of the Barangay Youth Address during the '
  'linggo ng kabataan.',
  'what does the sk do functions powers youth programs cbydp sobya')

A('88', 'Qualifications of elective SK officials', 'VIII',
  'The SK chairperson and members must be Filipino citizens; qualified voters '
  'of the katipunan ng kabataan; residents of the barangay for at least 1 year '
  'immediately before the election; at least 18 but not more than 24 years old '
  'on election day; able to read and write Filipino, English, the local '
  'language or Arabic; not related within the second civil degree of '
  'consanguinity or affinity to any incumbent elected national official, or '
  'any incumbent elected regional, provincial, city, municipal or barangay '
  'official in the locality; and never convicted of a crime involving moral '
  'turpitude.',
  'sk chairman chairperson age requirement qualifications who can run 18 24 relative')

A('89', 'Term of SK officials', 'VIII',
  'Article 89 provides that the SK chairperson and members hold office for 3 '
  'years unless sooner removed for cause, permanently incapacitated, deceased '
  'or resigned, and that an official who passes 24 during the term may serve '
  'the rest of it. The SK secretary and treasurer are coterminous with the '
  'chairperson who appointed them. Under art. 186, the start and duration of '
  'SK officials\' terms coincide with those of their counterparts outside the '
  'region, so national law, not art. 89, sets how long they actually serve.',
  'sk term how long three years over 24 age secretary treasurer')

A('94', 'Sangguniang kabataan funds', 'VIII',
  'The SK is funded as provided in Section 350 of the Code and from other '
  'sources; 10% of the general fund of the barangay is set aside for it (see '
  'also art. 624). The SK has financial independence: its funds are deposited '
  'in its own name in a government-owned bank in or nearest its area, with the '
  'SK chairperson and treasurer as signatories. The funds are allocated in an '
  'annual budget, and a supplemental budget if funds allow, in line with the '
  'barangay investment program and the Comprehensive Barangay Youth '
  'Development Plan. The sangguniang bayan or panlungsod reviews these budgets '
  'within 45 days of receipt, failing which the annual budget is deemed '
  'approved. Training appropriations may not exceed 15% of the SK fund.',
  'sk budget pondo how much 10 percent of the barangay funds training limit '
  'bank account')

A('98', 'Mandatory and continuing training of SK officials', 'VIII',
  'Every SK official, elected or appointed, and every member of the Local '
  'Youth Development Council must complete the mandatory training programs '
  'before assuming office, and attend the continuing training programs of the '
  'Bangsamoro Youth Commission and the MILG during incumbency. Deliberate '
  'failure to attend is sufficient ground for disqualification or disciplinary '
  'action. The mandatory programme includes 8 hours of onboarding for newly '
  'elected officials and the remaining 32 hours on Bangsamoro culture, history '
  'and autonomy, conflict-sensitivity and peacebuilding, and the Bangsamoro '
  'youth (see also art. 99).',
  'sk training required mandatory orientation hours 8 32')

A('101', 'The pederasyon ng mga sangguniang kabataan', 'VIII',
  'The SK chairpersons of the barangays of a municipality or city form the '
  'pambayang or panlungsod na pederasyon; the convenors of these form the '
  'panlalawigang pederasyon; and the convenors of the provincial pederasyons '
  'form the panrehiyong pederasyon for BARMM. Each pederasyon elects a '
  'president, vice president and other officers 30 days after the SK '
  'elections. The president at each level sits as an ex officio member of the '
  'sangguniang bayan, panlungsod or panlalawigan without further appointment, '
  'chairs its committee on youth, and sits on the local special bodies (see '
  'also art. 103).',
  'sk federation pederasyon president ex officio member sanggunian')

# ------------------------- creating a municipality, a city, a province ----
A('108', 'Manner of creating a municipality', 'XI',
  'A municipality may be created, divided, merged, abolished or have its '
  'boundary substantially altered by an act of the Parliament, approved by '
  'a majority of the votes cast in a plebiscite in the political units directly '
  'affected, and only where the Code\'s criteria are met. The creation may not '
  'reduce the land area, population and income of the original municipality '
  'below the minimum requirements, and its costs are borne by the petitioners. '
  'Once the law takes effect the Parliament sends it to the BEO, which holds '
  'the plebiscite within 120 days or the period the law sets (art. 111).',
  'who creates a municipality parliament act petition plebiscite process')

A('109', 'Requisites for creating a municipality', 'XI',
  'A municipality may not be created without: an average annual income of at '
  'least ₱2,500,000 for the immediately preceding 2 consecutive years, '
  'certified by the BLGF and counting general fund income exclusive of specific '
  'funds, transfers and non-recurring income; a population of at least 25,000 '
  'certified by the PSA; and a contiguous land area of at least 50 square '
  'kilometers certified by MENRE. The territory need not be contiguous if it '
  'comprises 2 or more islands, and the land area requirement does not apply '
  'to a municipality made up of 1 or more islands. It also needs a map by the '
  'provincial engineer and a deed of donation of a lot of at least 15,000 '
  'square meters for a permanent government center, with sites of at least '
  '5,000 square meters each for a market, a plaza or park, a school and a '
  'cemetery.',
  'how to create a new municipality requirements income population land area '
  'land needed site municipal hall market plaza cemetery square meters')

A('115', 'Creation of a tribal municipality', 'X',
  'The Parliament may create a tribal municipality for non-Moro indigenous '
  'peoples who are a minority in their province but natives of it, '
  'notwithstanding the usual population requirement, provided the population '
  'is at least 20,000, the NMIPs form the predominant population (as '
  'certified by MIPA, art. 116) and the area is contiguous. The Bangsamoro '
  'Government provides its finances until it qualifies for the NTA.',
  'tribal municipality indigenous nmip smaller population 20000 exemption')

A('118', 'Powers, functions, services and facilities of a municipality', 'XI',
  'A municipality performs functions and delivers services and facilities on '
  'agriculture; health; social services; environmental services; '
  'infrastructure, public works and local facilities; disaster risk reduction '
  'and management; public order; education, information and sports; trade, '
  'investments and industry; tourism; labour and employment; transportation and '
  'communications; housing, human settlements and urban development; '
  'industrial research and development, science and technology; tax '
  'information and modernization; cooperatives and social enterprises; human '
  'rights; and culture and the arts. These include communal irrigation systems '
  'and slaughterhouses; municipal roads, streets and bridges; seawalls and '
  'dikes; school buildings; clinics and health centers; inter-barangay and '
  'municipal waterworks, artesian wells, drainage and flood control; cultural '
  'centers, public parks and sports facilities; a lot for the public cemetery; '
  'a municipal solid waste management board and plan; and sites for fire and '
  'police stations and municipal jails.',
  'what does a municipality do services functions responsibilities mayor')

A('126', 'Classes of cities', 'XIV',
  'A city may be component, independent component or highly urbanized, and the '
  'Code\'s criteria do not affect the classification of existing cities. A city '
  'with at least 200,000 inhabitants certified by the PSA and a latest annual '
  'income of at least ₱50,000,000 at 1991 constant prices, certified by the '
  'city treasurer, is highly urbanized (art. 128). An independent component '
  'city is one whose charter bars its voters from voting for provincial '
  'officials (art. 127). Other cities are component cities of the province '
  'where they are located (art. 129). The Rules set no income, population or '
  'land-area requisites of their own for converting a municipality into a '
  'city; art. 10 speaks of the Parliament creating or converting '
  'municipalities and barangays.',
  'how to become a city conversion requirements income population cityhood highly '
  'urbanized component independent')

A('141', 'Authority to create a province', 'XVII',
  'A province may be created, converted, divided, merged, abolished or have its '
  'boundaries substantially altered only by an Act of Congress, so the '
  'requisites and procedures of the Local Government Code of 1991 apply. The '
  'Rules set no income, land area or population requisite of their own for a '
  'province.',
  'how to create a new province requirements income land area population congress')

A('143', 'Powers, functions, services and facilities of a province', 'XVII',
  'A province performs functions and delivers services on agriculture; health; '
  'social services; environmental services; infrastructure, public works and '
  'local facilities; disaster risk reduction and management; public order; '
  'education, information and sports; trade, investments and industry; '
  'tourism; labour and employment; transportation and communication; housing, '
  'human settlements and urban development; industrial research and '
  'development, science and technology; tax information and modernization; and '
  'cooperatives and social enterprises. These include inter-municipal '
  'irrigation and soil and water conservation; livestock markets and animal '
  'breeding stations; provincial and district hospitals and other tertiary '
  'health services; enforcing forestry laws in community-based forestry '
  'projects, communal forests and small watershed areas; pollution control '
  'and regulation of small-scale mining; provincial roads and bridges, piers '
  'and wharves, provincial buildings and jails; secondary, tertiary and '
  'technical school buildings; inter-municipal waterworks, drainage, sewerage, '
  'flood control and irrigation; and socialized housing support.',
  'what does a province do governor services functions responsibilities')

# ------------------------------------------------- elective officials ----
A('182', 'Qualifications of an elective local official', 'XXI',
  'An elective local official must be a citizen of the Philippines; a '
  'registered voter in the province, city, municipality or barangay where he '
  'intends to be elected or, for a member of the sangguniang panlalawigan, '
  'panlungsod or bayan, in the district where he intends to be elected; a '
  'resident of the LGU for at least 1 year immediately before election day; '
  'and able to read and write Filipino or any other Philippine language or '
  'dialect. A candidate for governor, vice governor or member of the '
  'sangguniang panlalawigan, or for mayor, vice mayor or member of the '
  'sangguniang panlungsod of a highly urbanised city, must be at least 23 '
  'years old on election day; for mayor or vice mayor of an independent '
  'component city, component city or municipality, at least 21; for member of '
  'the sangguniang panlungsod or sangguniang bayan, at least 18; for punong '
  'barangay or sangguniang barangay member, at least 18. A candidate for the '
  'sangguniang kabataan must be at least 18 but not more than 24 on election '
  'day and a qualified voter of the katipunan ng kabataan.',
  'who can run for mayor governor kagawad age requirement qualifications candidate '
  'residency sk')

A('183', 'Disqualifications from running for local office, including relatives', 'XXI',
  'The following are disqualified from running for any elective local position: '
  'those sentenced by final judgment for an offence involving moral turpitude '
  'or punishable by 1 year or more of imprisonment, within 2 years after '
  'serving sentence; those removed from office as a result of an administrative '
  'case; those convicted by final judgment for violating the oath of allegiance '
  'to the Republic; those with dual citizenship; fugitives from justice in '
  'criminal or non-political cases here or abroad (a person convicted by final '
  'judgment); permanent residents in a foreign country or those who have '
  'acquired the right to reside abroad and continue to avail of it after the '
  'Code took effect; the insane or feeble-minded; incumbent chief executives '
  'who seek the immediately lower position; and incumbents who fail to comply '
  'with Section 43 of the BLGC. Also disqualified are those related within the '
  'second civil degree of consanguinity or affinity, full or half blood, '
  'legitimate or illegitimate, including spouses, to any incumbent local '
  'official running for an elective position: they may not be candidates in the '
  'same election for a position in the same province, city, municipality or '
  'barangay. The second civil degree covers a person’s brothers and sisters, '
  'direct ascendants and direct descendants, including the adopted, and their '
  'spouses. Every candidate must state in the certificate of candidacy that he '
  'is not so related. Where candidates are not related to an incumbent but are '
  'related to each other, the one seeking the lower office is disqualified, and '
  'for the same position the BEO decides who may run by drawing lots.',
  'who cannot run disqualified banned convicted removed dual citizen green card '
  'political dynasty relative running same family second degree brother wife son '
  'certificate of candidacy')

A('186', 'Term of office of local officials', 'XXI',
  'Local elective officials serve a term of 3 years, starting from noon of 30 '
  'June 2022 immediately following the local elections. For barangay and '
  'sangguniang kabataan officials, the start and length of the term coincide '
  'with those of their counterparts outside the region. No elective local '
  'official may serve more than 3 consecutive terms in the same position, and '
  'voluntary renunciation of the office for any length of time is not an '
  'interruption in the continuity of service for the full term.',
  'how long is a term three years term limit reelection mayor governor when do they '
  'assume office june 30 barangay captain kagawad sk')

A('187', 'Minimum salaries of local elective officials', 'XXI',
  'An elective local official receives at least the monthly pay of the salary '
  'grade set under RA 6758, the Salary Standardization Law: governor SG-30, '
  'vice governor SG-28, sangguniang panlalawigan member SG-27; city mayor '
  'SG-30; city vice mayor SG-28 in a highly urbanised city and SG-26 in a '
  'component city; sangguniang panlungsod member SG-27 in a highly urbanised '
  'city and SG-25 in a component city; municipal mayor SG-28 within the MMA and '
  'SG-27 outside it; municipal vice mayor SG-26 within the MMA and SG-25 '
  'outside; sangguniang bayan member SG-25 within the MMA and SG-24 outside. '
  'These grades are minimums. Pay above the minimum is set by the sanggunian, '
  'takes effect only after the terms of those approving it have expired, may '
  'not exceed the budgetary limitation on personal services, and may not '
  'exceed the maximum for the position. Elective barangay officials receive '
  'honoraria of not less than ₱5,000 a month for the punong barangay and '
  '₱3,000 a month for sangguniang barangay members (see also art. 45).',
  'sahod salary of a mayor governor vice mayor how much do they earn salary grade')

A('412', 'Practice of profession by a local official', 'XXXXII',
  'Governors and city and municipal mayors may not practise their profession or '
  'engage in any occupation other than their functions as local chief '
  'executives. Sanggunian members may practise their professions, engage in any '
  'occupation or teach in schools except during session hours, but members who '
  'are lawyers may not appear as counsel in a civil case where an LGU or any '
  'government office is the adverse party; appear as counsel in a criminal case '
  'where a national or local government officer or employee is accused of an '
  'offence committed in relation to his office; collect any fee for appearing in '
  'administrative proceedings involving their own LGU; or use government '
  'property and personnel except in defending the government’s interest. '
  'Doctors of medicine may practise even during official hours, but only in '
  'emergencies and without monetary compensation. Separately, no elective local '
  'official may be appointed or designated to any public office during his '
  'tenure (see also art. 189).',
  'can a mayor practice law private practice business sideline lawyer doctor '
  'sanggunian member')

A('193', 'Vacancies and succession of local elective officials', 'XXI',
  'A permanent vacancy arises when an elective local official fills a higher '
  'vacant office, refuses to assume office, fails to qualify, dies, is removed '
  'from office, voluntarily resigns or is otherwise permanently incapacitated. '
  'When the office of governor or mayor is permanently vacant, the vice '
  'governor or vice mayor succeeds automatically, then the highest-ranking and '
  'then the second highest-ranking sanggunian member; a vacant vice governor '
  'or vice mayor post goes to the highest-ranking, then the second '
  'highest-ranking sanggunian member; and a vacant punong barangay post to the '
  'highest-ranking, then the second highest-ranking sangguniang barangay '
  'member. Successors serve the unexpired term. Ranking is by the proportion of '
  'votes each winning candidate obtained to the total registered voters in each '
  'district in the immediately preceding local elections, and ties are broken by '
  'drawing lots. A permanent sanggunian vacancy not covered by automatic '
  'succession is filled by appointment: by the Chief Minister, through the '
  'Senior Minister, for the sangguniang panlalawigan and the sangguniang '
  'panlungsod of a highly urbanised or independent component city; by the '
  'governor for the sangguniang panlungsod of a component city and the '
  'sangguniang bayan; and by the city or municipal mayor, on the sangguniang '
  'barangay’s recommendation, for the sangguniang barangay. (The article also '
  'names the Chief Minister for “the sangguniang bayan of municipalities within '
  'BARMM and other metropolitan political subdivisions as may be created by '
  'law”.) Except for the sangguniang barangay, the political party of the member '
  'who caused the vacancy nominates the replacement, and an appointment without '
  'the party’s certificate of membership and nomination is void; where that '
  'member belonged to no party, the vacancy is filled on the sanggunian’s '
  'recommendation. Except for barangay elections, no candidate who lost may be '
  'appointed within 1 year after the election. When the local chief executive '
  'is temporarily away for physical reasons such as leave or travel, he may '
  'designate an officer-in-charge in writing for limited administrative powers, '
  'for no more than 3 days. If the incapacity is for a legal reason such as '
  'suspension, or there is no designation, or it runs past 3 days, the vice '
  'governor or vice mayor (or in their absence the highest-ranking sanggunian '
  'member) automatically exercises the powers of the office, except the power '
  'to appoint, suspend or dismiss employees, which may be exercised only if the '
  'incapacity exceeds 30 working days.',
  'succession who takes over if the mayor dies resigns vacancy ranking '
  'replacement appointed to fill a vacant council seat kagawad died resigned party '
  'nomination acting mayor officer in charge oic when the mayor is away on leave '
  'suspended 30 days')

# ----------------------------------------- discipline, appeal, recall ----
A('195', 'Grounds for disciplinary action', 'XXI',
  'An elective local official may be censured, reprimanded, suspended or '
  'removed from office, after due notice and hearing, for disloyalty to the '
  'Republic; culpable violation of the Constitution; dishonesty, oppression, '
  'misconduct in office, gross negligence or dereliction of duty; commission of '
  'an offence involving moral turpitude or punishable by at least prision '
  'mayor (6 years and 1 day to 12 years); abuse of authority; unauthorised '
  'absence for 15 consecutive working days in the case of a local chief '
  'executive, or 4 consecutive sessions in the case of a sanggunian member; '
  'application for or acquisition of foreign citizenship or residence or the '
  'status of an immigrant of another country; and other grounds under the '
  'Code, RA 6713, RA 3019, the Administrative Code of 1987, the Revised Penal '
  'Code, the Bangsamoro Administrative Code (BAA 13) and other laws. Removal on '
  'these grounds is by order of the proper court or the disciplining authority, '
  'whichever first acquires jurisdiction.',
  'how to remove a mayor complaint case against official grounds misconduct '
  'absent abuse')

A('261', 'Where a complaint against an elective official is filed', 'XXV',
  'An administrative complaint against a local elective official must be '
  'verified and filed with the Office of the Chief Minister (OCM) when it is '
  'against an elective official of a province, a highly urbanised city or an '
  'independent component city; with the sangguniang panlalawigan when it is '
  'against an elective official of a component city or municipality; and with '
  'the sangguniang panlungsod or bayan concerned when it is against an elective '
  'barangay official. A complaint against any local elective official may also '
  'be filed with the OCM where there is reasonable ground to believe a fair and '
  'just resolution will not be obtained before the sanggunian with '
  'jurisdiction, such as a conflict of interest or where the case would be '
  'rendered moot.',
  'where do i file a complaint against a mayor barangay captain governor which '
  'office')

A('198', 'Preventive suspension', 'XXI',
  'Preventive suspension is imposed by the OCM on an elective official of a '
  'province or a highly urbanised or independent component city, by the '
  'governor on an elective official of a component city or municipality, and by '
  'the mayor on an elective barangay official. It may be imposed at any time '
  'after the issues are joined, when the evidence of guilt is strong and, given '
  'the gravity of the offence, there is great probability that the respondent’s '
  'continuance in office could influence the witnesses or threaten the records '
  'and other evidence. A single preventive suspension may not exceed 60 days, '
  'and where several cases are filed an official may not be preventively '
  'suspended for more than 90 days within a single year on grounds existing and '
  'known at the time of the first suspension. When it expires the official is '
  'deemed reinstated, and the proceedings must end within 120 days from formal '
  'notice of the case. Abuse of the power is penalised as abuse of authority. No '
  'preventive suspension may be imposed within 90 days before a local election, '
  'and one already imposed is lifted when that period starts (see also art. '
  '196).',
  'preventive suspension how long 60 days 90 days suspended mayor reinstated')

A('199', 'Salary during suspension', 'XXI',
  'An elective local official under preventive suspension receives no salary or '
  'compensation during the suspension, but on later exoneration and '
  'reinstatement is paid the full salary or compensation, including other '
  'emoluments, that accrued during the suspension.',
  'is a suspended official paid back pay salary during suspension cleared')

A('201', 'Time limits, decision and penalties in administrative cases', 'XXI',
  'Within 7 days of the filing of a complaint, the OCM or the sanggunian '
  'requires the respondent to answer within 15 days, and starts the '
  'investigation within 10 days of the answer (see also art. 196). The '
  'investigation must end within 90 days of its start, and the OCM or the '
  'sanggunian renders a written decision within 30 days after it ends; if a '
  'sanggunian fails to decide in that time, the recommended resolution becomes '
  'the decision. The penalty of suspension may not exceed the respondent’s '
  'unexpired term or 6 months for every administrative offence, and does not '
  'bar the respondent’s candidacy as long as he meets the qualifications for '
  'the office. The penalty of removal from office bars the respondent from '
  'running for any elective position. Copies of all decisions go to the MILG.',
  'how long does an administrative case take 90 days decision 30 days penalty for '
  'a mayor found guilty suspension six months removal banned from running')

A('202', 'Appeal from a decision in an administrative case', 'XXII',
  'A decision in an administrative case rendered by the sangguniang panlungsod '
  'of a component city or the sangguniang bayan may be appealed to the '
  'sangguniang panlalawigan. One rendered by the sangguniang panlalawigan or '
  'the sangguniang panlungsod of a highly urbanised or independent component '
  'city may be appealed to the Office of the Chief Minister (OCM), whose '
  'decisions are final and executory. An appeal to the OCM is taken within 30 '
  'days of notice of the decision, or of the denial of a motion for '
  'reconsideration (see also art. 203), by filing a notice of appeal with proof '
  'of service on the sanggunian and the affected parties and paying the appeal '
  'fee (art. 204).',
  'appeal an administrative decision 30 days where to appeal chief minister')

A('205', 'Appeal fee, memorandum and finality', 'XXII',
  'The appellant pays the OCM an appeal fee of ₱3,000 within the same 30-day '
  'period for filing the notice of appeal. The appeal memorandum is filed within '
  '30 days of the notice of appeal (art. 208), verified and in 3 copies, with a '
  'concise statement of the facts, issues and grounds, a certificate of '
  'non-forum shopping, and a legible duplicate original or certified true copy '
  'of the decision appealed (art. 209). The appeal is perfected on the filing of '
  'the notice, payment of the fee and filing of the memorandum (art. 207). An '
  'OCM decision becomes final 15 days after the parties receive it unless a '
  'motion for reconsideration is filed in that period, and only 1 motion for '
  'reconsideration per party is allowed (art. 216).',
  'appeal fee how much 3000 copies memorandum final 15 days')

A('223', 'Recall of a local official', 'XXIII',
  'The registered voters of an LGU may recall its elective official for loss of '
  'confidence. An official may be the subject of a recall election only once '
  'during his term, and no recall may take place within 1 year from the date he '
  'assumed office or within 1 year immediately before a regular local election '
  '(see also art. 228).',
  'recall remove an official loss of confidence how often once per term one year')

A('224', 'Petition for recall and the number of signatures required', 'XXIII',
  'The recall of a provincial, city, municipal or barangay official starts with '
  'a petition of a registered voter, supported by the registered voters of the '
  'LGU at the election in which the official was elected: at least 25% where '
  'the voting population is less than 20,000; at least 20%, and never fewer '
  'than 5,000, where it is at least 20,000 but not more than 75,000; at least '
  '15%, and never fewer than 15,000, where it is more than 75,000 but not more '
  'than 300,000; and at least 10%, and never fewer than 45,000, where it is '
  'over 300,000. The petition is filed with the COMELEC through the BEO, which '
  'certifies the sufficiency of the signatures within 15 days of filing; a '
  'petition without the required number is automatically nullified.',
  'how many signatures to recall a mayor percentage requirement petition voters')

A('225', 'The recall election', 'XXIII',
  'After a valid petition is filed, the COMELEC or BEO sets the recall election '
  'not later than 30 days after the petition procedure is completed for a '
  'barangay, city or municipal official, and 45 days for a provincial official. '
  'The official sought to be recalled is automatically a registered candidate. '
  'The recall takes effect only when a successor, the candidate with the most '
  'votes, is elected and proclaimed; if the official gets the most votes, '
  'confidence in him is affirmed and he stays in office (see also art. 226). '
  'The official may not resign while the recall process is in progress (art. '
  '227).',
  'when is the recall election held 30 days 45 days is the official a candidate')

# ----------------------------------------------- appointive officials ----
A('144', 'Officials of a province', 'XVII',
  'A province has an elected governor, vice governor and sangguniang '
  'panlalawigan members. It also has a secretary to the sangguniang '
  'panlalawigan, a treasurer, an assessor, an accountant, an engineer, a budget '
  'officer, a planning and development coordinator, a legal officer, an '
  'administrator, a health officer, a social welfare and development officer, '
  'a nutrition action officer, a general services officer, an agriculturist, a '
  'veterinarian, a disaster risk reduction and management officer, a tourism '
  'officer, an environment and natural resources officer, a cooperative '
  'development officer, a persons with disability affairs officer, a youth '
  'development officer and an information officer. It may appoint an '
  'architect, a population officer, a human resources management officer, a '
  'local economic investment promotion officer, a community-based training for '
  'enterprise development officer and a communications technology officer. '
  'New offices are subject to the limitations on personal services, and '
  'qualified residents of the province are preferred in appointments.',
  'what offices must a province have required officials positions department heads')

A('131', 'Officials of a city', 'XV',
  'A city has an elected mayor, vice mayor and sangguniang panlungsod members. '
  'Its appointed officials include a secretary to the sangguniang panlungsod, a '
  'treasurer, an assessor, an accountant, a budget officer, a planning and '
  'development coordinator, an engineer/building official, a health officer, a '
  'civil registrar, an agriculturist, an environment and natural resources '
  'officer, a social welfare and development officer, a nutrition action '
  'officer, an information officer, an administrator, a disaster risk '
  'reduction and management officer, a legal officer, a veterinarian, a general '
  'services officer, a youth development officer, a cooperatives development '
  'officer, a senior citizens affairs officer and a persons with disability '
  'affairs officer. It may also have an architect, a human resources management '
  'officer, a local economic investment promotion officer, a community-based '
  'training for enterprise development officer, an information and '
  'communications technology officer and a tourism officer; a tourism officer '
  'is mandatory for a city with major tourism industries. New offices are '
  'subject to the limitations on personal services.',
  'what offices must a city have required officials positions department heads')

A('119', 'Officials of a municipality', 'XII',
  'A municipality has an elected mayor, vice mayor and sangguniang bayan '
  'members; for a newly created municipality, the Office of the Chief Minister '
  'may appoint a caretaker. It also has a secretary to the sangguniang bayan, a '
  'treasurer, an assessor, an accountant, a budget officer, a planning and '
  'development coordinator, an engineer/building official, a health officer, a '
  'nutrition action officer, a civil registrar, an agriculturist, an '
  'environment and natural resources officer, a social welfare and development '
  'officer, an information officer, an administrator, a disaster risk reduction '
  'and management officer, a youth development officer, a cooperatives '
  'development officer, a senior citizens affairs officer and a persons with '
  'disability affairs officer (a 4th to 6th class municipality may designate a '
  'focal person instead of the last). It may appoint a legal officer, a '
  'population officer, an architect, a veterinarian, a human resources '
  'management officer, a local economic investment promotion officer, a '
  'community-based training for enterprise development officer, a local '
  'women’s development officer, an information and communications technology '
  'officer and a tourism officer; a tourism officer is mandatory for a '
  'municipality with major tourism industries. New offices are subject to the '
  'limitations on personal services, and qualified residents are preferred in '
  'appointments.',
  'what offices must a municipality have required optional officials department '
  'heads town hall')

A('132', 'Appointment of city department heads', 'XV',
  'Unless the Code or other laws provide otherwise, the heads of departments '
  'and offices of a city are appointed by the city mayor with the concurrence '
  'of a majority of all the sangguniang panlungsod members, subject to civil '
  'service law, rules and regulations. The sangguniang panlungsod acts on the '
  'appointment within 15 days of its submission, otherwise the appointment is '
  'deemed confirmed.',
  'who appoints department heads confirmation sanggunian 15 days deemed confirmed')

A('241', 'The local administrator', 'XXIV',
  'An administrator must be a citizen of the Philippines, a resident of the LGU, '
  'of good moral character, a college graduate preferably in public '
  'administration, law or a related course, with second level civil service '
  'eligibility or its equivalent, and at least 5 years of management and '
  'administration experience for a provincial or city administrator and 3 years '
  'for a municipal administrator. The term is coterminous with the appointing '
  'authority, and the post is mandatory for provincial, city and municipal '
  'governments. The administrator develops and implements management and '
  'administration plans approved by the governor or mayor, assists in '
  'coordinating the work of all the LGU’s officials, maintains a sound '
  'personnel programme based on merit, conducts continuing organisational '
  'development, and advises the governor or mayor and the sanggunian on '
  'management and administration.',
  'what does an administrator do duties mandatory optional')

A('231', 'The local treasurer', 'XXIV',
  'The treasurer is appointed by the Secretary of Finance from a list of at '
  'least 3 ranking, eligible recommendees of the governor or mayor, subject to '
  'civil service law, and is under the administrative supervision of the '
  'governor or mayor. The treasurer must be a citizen, a resident of the LGU, of '
  'good moral character, a college graduate preferably in commerce, public '
  'administration or law, eligible for local treasurers, with at least 5 years '
  'of treasury or accounting experience for a city or provincial treasurer and '
  '3 years for a municipal treasurer. The post is mandatory for provincial, city '
  'and municipal governments. The treasurer advises on the disposition of local '
  'funds, takes custody of and manages the LGU’s funds, takes charge of the '
  'disbursement of all local government funds, inspects private commercial and '
  'industrial establishments in relation to tax ordinances, maintains and '
  'updates the tax information system, and reports collections to the MFBM. '
  'The provincial treasurer exercises technical supervision over the treasury '
  'offices of component cities and municipalities.',
  'what does the treasurer do duties who appoints the treasurer')

A('233', 'The local assessor', 'XXIV',
  'An assessor must be a citizen, a resident of the LGU, of good moral '
  'character, a college graduate preferably in real estate management, civil or '
  'mechanical engineering, commerce or a related course, with a real estate '
  'service licence and at least 5 years of real property assessment experience '
  'for a city or provincial assessor and 3 years for a municipal assessor. The '
  'post is mandatory for provincial, city and municipal governments. The '
  'assessor ensures that the laws on the appraisal and assessment of real '
  'property are properly executed, installs and maintains a real property '
  'identification and accounting system and a tax mapping system, conducts '
  'frequent physical surveys to verify that all real property is properly '
  'listed in the assessment rolls, prepares the schedule of fair market values, '
  'issues certified copies of assessment records on payment of a fee, and '
  'reports all assessments every semester to the local chief executive and the '
  'sanggunian.',
  'what does the assessor do duties property valuation tax declaration')

A('239', 'The local health officer', 'XXIV',
  'A health officer must be a citizen, a resident of the LGU, of good moral '
  'character and a licensed medical practitioner, with at least 5 years of '
  'practice for a provincial or city health officer and 3 years for a municipal '
  'health officer. This article makes the post mandatory for provincial and '
  'city governments; art. 119 also lists a municipal health officer among a '
  'municipality’s officials. The health officer takes charge of the office on '
  'health services and supervises its staff, formulates measures and gives '
  'technical support on health services, executes and enforces public health '
  'and nutrition laws and ordinances, directs sanitary inspection of '
  'establishments, recommends health ordinances through the local health board, '
  'and is in the frontline of health services during and after disasters. A '
  'provincial health officer supervises the health officers of component cities '
  'and municipalities.',
  'what does the health officer do municipal doctor duties mandatory')

A('399', 'Appointments, eligibility, nepotism and temporary employment', 'XXXXI',
  'Appointments in LGUs, except to positions that are policy-determining, '
  'primarily confidential or highly technical, are made only by merit and '
  'fitness, as far as practicable by competitive examination. The local chief '
  'executive, or the presiding officer of the sanggunian where applicable, '
  'appoints all officials and employees paid wholly or partly from local '
  'funds. A permanent appointment goes to a person who meets all the '
  'requirements of the position, including the civil service eligibility; where '
  'no qualified eligible is available, a temporary appointment may be issued to '
  'one who meets all requirements except eligibility, for no more than 12 '
  'months. Appointments are submitted to the Civil Service Commission (CSC) for '
  'attestation within 30 days of issuance, otherwise they become ineffective '
  'after the 30 days lapse. No person may be appointed in the local career '
  'service if related within the fourth civil degree of consanguinity or '
  'affinity to the appointing or recommending authority. Emergency or casual '
  'workers hired through job orders for projects authorised by the sanggunian '
  'need no CSC attestation, but may be employed for no more than 6 months (see '
  'also art. 398).',
  'nepotism relative hiring fourth degree temporary casual appointment how long '
  'civil service attestation eligibility requirements for local government job '
  'qualification standards')

A('406', 'Leave of local officials and employees', 'XXXXI',
  'Local elective officials have the same leave privileges as appointive local '
  'officials, subject to CSC standards, including cumulation and commutation. '
  'After 6 months of continuous satisfactory service, officials and employees '
  'earn 15 days of vacation leave with full pay for each year of service, and '
  'they also earn 15 days of sick leave with full pay each year, both counted '
  'without Saturdays, Sundays and holidays. A married woman in the LGU’s '
  'service is entitled to 105 days of maternity leave with pay. Who approves '
  'the leave of an elective official is set by art. 190: the Chief Minister or '
  'the Minister of the Interior and Local Government for governors and the '
  'mayors of highly urbanised and independent component cities and of the '
  'Special Geographic Area’s municipalities; the governor for mayors of '
  'component cities and municipalities; and the city or municipal mayor for '
  'punong barangays. An application not acted on within 5 working days is '
  'deemed approved.',
  'vacation sick leave how many days maternity who approves the mayor leave')

# ------------------------------------------ prohibited acts, penalties ----
A('410', 'Prohibited business and pecuniary interest', 'XXXXII',
  'A local government official or employee may not, directly or indirectly, '
  'engage in any business transaction with the LGU he serves or supervises, or '
  'with its boards, officials, agents or attorneys, by which money, property or '
  'anything of value is to be paid out of the LGU’s resources to him or his '
  'firm; hold an interest in any cockpit or other game licensed by an LGU; '
  'purchase any real estate or other property forfeited in favour of an LGU for '
  'unpaid taxes or assessments or by legal process; be a surety for any person '
  'contracting or doing business with an LGU for which a surety is required; or '
  'possess or use any public property of an LGU for private purposes. The '
  'prohibitions of RA 6713, the Code of Conduct and Ethical Standards for '
  'Public Officials and Employees, also apply.',
  'conflict of interest can a mayor do business with the town cockpit auction '
  'surety corruption prohibited')

A('411', 'Penalty for prohibited business and pecuniary interest', 'XXXXII',
  'A local official, and any person dealing with him, who violates the '
  'prohibitions on business and pecuniary interest is punished by imprisonment '
  'of not less than 6 months and 1 day but not more than 6 years, or a fine of '
  'not less than ₱3,000 but not more than ₱10,000, or both, at the discretion of '
  'the court. (The article refers to the prohibitions “under ARTICLE 411”; they '
  'are in art. 410.)',
  'penalty fine jail for conflict of interest prohibited business how much '
  'multa parusa')

A('417', 'Liability for violating the Code', 'XXXXII',
  'Any official or employee who acts in violation of the provisions of the Code '
  'is administratively liable, without prejudice to the filing of a criminal or '
  'civil case, and administrative action is without prejudice to any other '
  'liability under national and regional laws (see also art. 418). The IRR '
  'fixes specific penalties only for particular acts, for example a fine of '
  '₱40,000 to ₱1,200,000, suspension or imprisonment of up to 1 year for a '
  'treasurer or chief accountant who fails to post and publish the itemised '
  'monthly collections and disbursements (art. 415).',
  'penalty fine for violating the code how much jail time general penalty multa '
  'administrative liability')

A('404', 'Compensation, and an older barangay honoraria schedule', 'XXXXI',
  'The compensation of local officials and employees is set by the sanggunian, '
  'subject to the budgetary limitations on personal services. No elective or '
  'appointive local official or employee may receive additional, double or '
  'indirect compensation unless a law specifically authorises it; pensions and '
  'gratuities do not count as such. This article also carries an older floor '
  'for barangay honoraria of not less than ₱1,000 a month for the punong '
  'barangay and ₱600 a month for sangguniang barangay members. Articles 45 and '
  '187 of the same Rules set the floors at ₱5,000 for the punong barangay and '
  '₱3,000 for sangguniang barangay members; the published IRR contradicts '
  'itself here, and the ₱5,000 and ₱3,000 figures are the ones repeated in 2 '
  'articles.',
  'barangay honorarium conflicting rates 1000 600 which is correct contradiction '
  'double compensation')

# --------------------------------------------- local special bodies ----
A('272', 'The local development council', 'XXVI',
  'Each LGU has a comprehensive multi-sectoral development plan, such as a '
  'physical framework plan, comprehensive development plan and investment '
  'programme, initiated by its development council and approved by its '
  'sanggunian. The provincial, city, municipal or barangay development council '
  'assists the sanggunian in setting the direction of economic and social '
  'development and coordinates development efforts within its territory. The '
  'council is headed by the local chief executive (art. 273) and meets at least '
  'once every 6 months or as often as necessary (art. 276).',
  'local development council ldc what is it who heads it meetings')

A('273', 'Composition of the local development council', 'XXVI',
  'A city or municipal development council is headed by the mayor, with all the '
  'punong barangays of the city or municipality, the chairperson of the '
  'sanggunian’s committee on appropriations, the Member of Congress of the '
  'district or a representative, a Member of the Parliament or a '
  'representative, and representatives of non-governmental organisations '
  'operating there, who make up not less than one-fourth of the fully organised '
  'council. A provincial council is headed by the governor with all the mayors '
  'of component cities and municipalities in place of the punong barangays; a '
  'barangay council is headed by the punong barangay with the sangguniang '
  'barangay members, NGO representatives (at least one-fourth), and '
  'representatives of the Member of Congress and a Member of the Parliament. '
  'As far as practicable, at least 40% of a council’s members are women. NGOs '
  'choose their representatives within 60 days from the start of the council’s '
  'organisation, and the sanggunian accredits them under MILG guidelines (art. '
  '274).',
  'who sits on the development council ngo representation one fourth composition '
  'women 40 percent')

A('269', 'Representation of indigenous peoples and settlers in local bodies', 'XXVI',
  'Indigenous peoples are guaranteed mandatory representation in the local '
  'policy-making bodies of an LGU when they make up at least 5% of its '
  'population but not more than 50% of its local elective officials, or when a '
  'native title recognised by the Ministry of Indigenous Peoples’ Affairs (MIPA) '
  'lies within the LGU; the selection follows joint MIPA and MILG guidelines '
  'that respect indigenous customs. Settler communities are guaranteed the same '
  'on the same 5% and 50% test, under MILG guidelines (art. 270). Women are not '
  'given a fixed share of every special body; the IRR asks that at least 40% of '
  'the members of the development council and of the disaster risk reduction '
  'and management council be women, as far as practicable (arts. 273 and 294).',
  'indigenous peoples representation ip mandatory representative settlers women '
  'quota 40 percent gender in councils boards')

A('282', 'The local school board', 'XXVI',
  'Every province, city and municipality has a school board. A provincial '
  'school board is co-chaired by the governor and the division superintendent '
  'of schools, and a city board by the city mayor and the city superintendent; '
  'their members are the Madaris division superintendent, the chairperson of '
  'the sanggunian’s education committee, the treasurer, the pederasyon ng mga '
  'sangguniang kabataan representative in the sanggunian, the elected president '
  'of the federation of parents-teachers associations, and the elected '
  'representatives of the teachers’ organisation and of the non-academic '
  'personnel of public schools. A municipal school board is co-chaired by the '
  'mayor and a representative of the MBHTE designated by the Minister, with the '
  'same members plus a representative of Madaris from the public school '
  'system. These duties may not be delegated, and as far as practicable the '
  'student councils are represented.',
  'school board composition who sits deped mbhte superintendent pta teachers madaris')

A('287', 'The special education fund', 'XXVI',
  'The proceeds of the additional 1% tax on real property accruing to the '
  'Special Education Fund (SEF) are released automatically to the local school '
  'boards; in a province they are divided equally between the provincial and '
  'municipal school boards. The school board determines the annual supplemental '
  'budgetary needs for the operation and maintenance of public schools, '
  'reflected in a school board budget from its SEF share, and authorises the '
  'treasurer to disburse from the SEF (art. 283). The budget is prepared by the '
  'division superintendent, city superintendent or district supervisor, needs a '
  'majority of all members to approve, and gives priority to the construction, '
  'repair and maintenance of public elementary and secondary school buildings '
  'and facilities, extension classes when necessary, and sports activities at '
  'the division, district, municipal and barangay levels (art. 286).',
  'sef special education fund what can it be spent on 1 percent real property tax')

A('288', 'The local health board', 'XXVI',
  'Every province, city and municipality has a health board chaired by the '
  'governor or mayor, with the health officer as vice-chairperson and, as '
  'members, the chairperson of the sanggunian’s committee on health, a '
  'representative of the private sector or an NGO involved in health services, '
  'and a representative of the Ministry of Health (MOH). Where an LGU does not '
  'fully exercise its devolved health powers, the local chief executive and the '
  'highest MOH health official in the locality co-chair the board. The board '
  'proposes to the sanggunian, under MOH standards, the annual budgetary '
  'allocations for the operation and maintenance of health facilities and '
  'services, and advises the sanggunian on health matters (art. 289).',
  'health board composition who sits budget for health facilities')

A('293', 'The local peace and order council', 'XXVI',
  'Every province, city and municipality has a peace and order council under '
  'E.O. No. 309 (1988), as amended by E.O. No. 773 (2009), with the composition '
  'and functions that order prescribes. A council may also create ad hoc bodies '
  'to settle disputes or ridos in its LGU, composed of respected members of the '
  'community such as traditional leaders, religious leaders, women and others '
  'whose involvement makes a settlement more likely.',
  'peace and order council popc what does it do composition rido')

A('294', 'The local disaster risk reduction and management council', 'XXVI',
  'Every province, city and municipality has a disaster risk reduction and '
  'management council under RA 10121, with the composition and functions that '
  'law prescribes and, as far as practicable, at least 40% women members. The '
  'barangay disaster risk reduction and management committee has ceased to '
  'exist; its powers and functions pass to the barangay development council, '
  'which serves as the council in every barangay (art. 302). The local chief '
  'executive chairs the council (art. 303), which approves, monitors and '
  'evaluates the local disaster risk reduction and management plans, '
  'integrates disaster risk reduction and climate change adaptation into local '
  'plans and budgets, and recommends forced or pre-emptive evacuation (art. '
  '304).',
  'ldrrmc bdrrmc disaster council calamity who chairs plan evacuation')

A('314', 'People’s and non-governmental organisations', 'XXIX',
  'LGUs promote the establishment and operation of independent people’s '
  'organisations, NGOs and the private sector as active partners in local '
  'autonomy, and involve them directly in local special bodies, the delivery of '
  'basic services, joint ventures, financial and other assistance, and '
  'infrastructure projects. An LGU may, through its local chief executive and '
  'with the concurrence of the sanggunian, give financial or other assistance '
  'to such organisations for economic, socially oriented, environmental or '
  'cultural projects within its territory (art. 315), and may enter into joint '
  'ventures and cooperative arrangements with them to deliver basic services, '
  'build capability and livelihood, and develop local enterprises (art. 319).',
  'ngo po civil society partnership joint venture assistance accreditation')

# -------------------------------- land, roads, boundaries, devolution ----
A('366', 'Naming of local government units and public places', 'XXXV',
  'The sanggunian of a city or municipality may, in consultation with the '
  'Bangsamoro Commission for the Preservation of Cultural Heritage (BCPCH), '
  'change the names of its barangays (on the sangguniang barangay’s '
  'recommendation), roads, streets and bridges, public schools, hospitals and '
  'health facilities, and other public places it owns (arts. 364 and 365); the '
  'Parliament or the sangguniang panlalawigan does the same for component '
  'cities and municipalities and for provincial roads, schools and facilities '
  '(art. 363). A name with historical, cultural or ethnic significance may be '
  'changed only by unanimous vote of the sanggunian in consultation with the '
  'BCPCH, and no change in the name of an LGU takes effect unless ratified in a '
  'plebiscite. Naming after a living person is not allowed, a change needs a '
  'justifiable reason, no change may be made more than once every 10 years, and '
  'the whole length of a street has only one name. A public school is renamed '
  'only on the local school board’s recommendation, and a public hospital or '
  'health facility only on the local health board’s.',
  'rename a barangay street can you name something after a living person how often '
  '10 years')

A('368', 'Period of devolution', 'XXXVI',
  'Bangsamoro ministries, offices and agencies gradually devolve to LGUs the '
  'powers, functions and responsibility for providing basic services and '
  'facilities under the Code within 5 years after the Code took effect. The '
  'transfer follows guidelines based on the Devolution Committee’s '
  'comprehensive assessment of each LGU’s financial viability and technical '
  'capacity (art. 369), and includes the records, equipment and other assets of '
  'the offices concerned, with all the assets of the ministries’ municipal '
  'offices going to the municipal government (art. 685).',
  'devolution transfer of services how long five years assets equipment')

A('374', 'Full devolution of Marawi, Cotabato City and Basilan', 'XXXVI',
  'The cities of Marawi and Cotabato, and the province of Basilan with its '
  'component municipalities and Lamitan City, continue to enjoy their full '
  'devolution status. This does not prejudice the power of the Bangsamoro '
  'Government to set up its offices in those LGUs to deliver its services.',
  'which lgus are fully devolved marawi cotabato city basilan lamitan status')

A('378', 'Eminent domain by a local government unit', 'XXXVIII',
  'An LGU may, through its chief executive and acting under an ordinance, '
  'exercise the power of eminent domain for public use, purpose or welfare of '
  'the poor and the landless, on payment of just compensation, but only after a '
  'valid and definite offer has been made to the owner and not accepted. Public '
  'uses include socialised housing, roads and bridges, public buildings, parks, '
  'markets, water systems, cemeteries, drainage, irrigation and health centres '
  '(art. 379). If purchase fails, the sanggunian authorises the chief executive '
  'by resolution to start expropriation, and the LGU may take possession at once '
  'on filing the case and depositing with the court at least 15% of the '
  'property’s fair market value based on its current tax declaration (art. 382). '
  'The court fixes the amount to be paid, based on the fair market value at the '
  'time of taking (art. 383).',
  'expropriation can the government take my land eminent domain deposit 15 percent '
  'just compensation')

A('384', 'Reclassification of agricultural land', 'XXXIX',
  'A city or municipality may reclassify agricultural land through an ordinance '
  'enacted after public hearings, provided it has an approved zoning ordinance '
  'implementing its comprehensive land use plan. Land may be reclassified when '
  'it ceases to be economically feasible and sound for agriculture, as '
  'determined by the Ministry of Agriculture, Fisheries and Agrarian Reform '
  '(MAFAR), or when it will have substantially greater economic value for '
  'residential, commercial or industrial use, as determined by the sanggunian. '
  'Reclassification is limited to 15% of the total agricultural land area at '
  'the time the ordinance is passed for a highly urbanised or independent '
  'component city, 10% for a component city or a 1st to 3rd class '
  'municipality, and 5% for a 4th to 6th class municipality (see also art. '
  '385).',
  'reclassify farm land to residential commercial conversion limit percentage '
  'ordinance')

A('386', 'Reclassification beyond the limit, and agrarian reform land', 'XXXIX',
  'The Chief Minister may, when public interest requires and on the '
  'recommendation of the BEDC, authorise a city or municipality to reclassify '
  'land beyond the percentage limits, the recommendation being based on food '
  'production, human settlements, ecological and other factors. Agricultural '
  'land distributed to agrarian reform beneficiaries is reclassified on '
  'application of the beneficiary or the landowner, with due notice to the '
  'affected parties, and on full payment of the beneficiary’s obligation (art. '
  '385). Where a ministry, office or agency must approve a reclassification, '
  'failure to act on a complete application within 3 months is deemed approval '
  '(art. 388).',
  'carp agrarian reform beneficiaries reclassified land exceed limit chief minister '
  'bedc approval 3 months')

A('390', 'Permanent closure of roads', 'XXXX',
  'An LGU may, through an ordinance, permanently or temporarily close or open '
  'any road, alley, park or square within its jurisdiction (art. 389). A '
  'permanent closure needs a compelling reason such as a change in land use or '
  'new infrastructure, an adequate substitute when necessary, provision for '
  'public safety, and an ordinance approved by at least two-thirds of all the '
  'members of the sanggunian. Public hearings must be held first, with notices '
  'and copies of the proposed ordinance posted for at least 3 consecutive weeks '
  'in conspicuous places and near the street or park to be closed. No freedom '
  'park may be closed permanently without providing for its relocation.',
  'close a road street permanently two thirds vote posting three weeks')

A('391', 'Temporary closure for a fiesta or an activity', 'XXXX',
  'Any national, regional or local road, alley, park or square may be '
  'temporarily closed during an actual emergency, fiesta celebrations, public '
  'rallies, agricultural or industrial fairs, or public works, '
  'telecommunications and waterworks projects, for a period the local chief '
  'executive specifies in a written order: not more than 9 days for a fiesta, '
  'and as necessary and reasonable for fairs and public works. An LGU may also '
  'temporarily close and regulate a street for markets such as Sunday, flea or '
  'night markets. No road, alley, park or square may be temporarily closed for '
  'athletic, cultural or civic activities not officially sponsored, recognised '
  'or approved by the LGU.',
  'close the street for a fiesta how many days nine basketball court activity '
  'night market')

A('392', 'Who settles a boundary dispute', 'XXXX',
  'A boundary dispute between barangays in the same city or municipality goes '
  'to the sangguniang panlungsod or bayan concerned; between barangays of '
  'different cities or municipalities in the same province, to the sangguniang '
  'panlalawigan; between 2 or more municipalities in the same province, to the '
  'sangguniang panlalawigan; between municipalities or component cities of '
  'different provinces, jointly to the sanggunians of the provinces; between a '
  'component city or municipality and a highly urbanised city, or between '
  'highly urbanised cities, jointly to their sanggunians; and between provinces, '
  'or between a province and an independent component or highly urbanised city, '
  'jointly to the sanggunians of the province and city. A dispute with an LGU '
  'outside the region goes jointly to the higher sanggunians of the LGUs at the '
  'same level, with recourse to the courts where amicable settlement fails.',
  'boundary dispute between barangays towns who settles it jurisdiction')

A('393', 'Procedure and time limits for a boundary dispute', 'XXXX',
  'A sanggunian starts a case by filing a petition, as a resolution, with the '
  'sanggunian having jurisdiction, attaching the law creating the LGU, a map '
  'certified by the LMB, the technical description of the boundaries, the '
  'assessor’s certification and residents’ sworn statements. The LGU complained '
  'against has 15 working days to answer, and the hearing is held within 5 '
  'working days after the answer. If the sanggunian fails to settle the dispute '
  'amicably within 60 days of its referral, it issues a certification; the '
  'dispute is then formally tried and decided within 60 days of that '
  'certification, and copies of the decision go to the parties, the MILG, the '
  'assessor, the COMELEC, the PSA and others within 15 days. Any party may '
  'elevate the decision to the proper Regional Trial Court in the time and '
  'manner the Rules of Court prescribe, and the court decides within 1 year of '
  'the filing. Until the dispute is finally resolved, the status of the area '
  'before the dispute is maintained (art. 394).',
  'how long to settle a boundary dispute 60 days appeal court one year status quo')

# ---------------------------------------------------- local taxation ----
A('425', 'Fundamental principles of local taxation', 'XXXXIII',
  'The taxing and revenue-raising powers of the region’s local government units '
  'observe the principles of uniformity and equity. Taxes, fees and charges must '
  'be equitable and, as far as practicable, consider the taxpayer’s ability to '
  'pay and avoid direct duplicate taxation; be levied and collected only for '
  'public purposes; not be unjust, excessive, oppressive or confiscatory; not be '
  'contrary to law, public policy, national economic policy or in restraint of '
  'trade; and take into consideration the principles of Shari’ah as relevant. '
  'The collection of local taxes may in no case be let or delegated to a private '
  'person, and the revenue collected inures solely to the benefit of the local '
  'government unit levying it, unless otherwise provided.',
  'principles of local tax rules fair uniform ability to pay shariah')

A('485', 'Public hearing and publication of a tax ordinance', 'XXXXXIII',
  'Public hearings must be held before a tax ordinance or revenue measure is '
  'enacted (see also art. 484). Within 10 days after approval, certified true '
  'copies of provincial, city and municipal tax ordinances and revenue measures '
  'are published in full for 3 consecutive days in a newspaper of local '
  'circulation, or, where there is none, posted in at least 2 conspicuous and '
  'publicly accessible places. They are also posted on the local government '
  'unit’s website or an online platform the sanggunian authorizes, and through '
  'the Bangsamoro Online Register of Ordinances. No tax ordinance takes effect '
  'until 15 days after its publication.',
  'public hearing required tax ordinance publication posting 10 days three days '
  'when does a tax ordinance take effect 15 days')

A('488', 'Authority to adjust tax rates', 'XXXXXIII',
  'A local government unit may adjust its tax rates not oftener than once every '
  '5 years, unless the Code provides otherwise, and in no case may the '
  'adjustment exceed 10% of the rates fixed under the Code.',
  'can the municipality raise taxes how often five years 10 percent increase limit')

A('430', 'Provincial tax on the transfer of real property', 'XXXXIV',
  'A province may levy a tax on the sale, donation, barter or any other mode of '
  'transferring ownership or title to real property at not more than 50% of 1% '
  'of the total consideration, or of the fair market value where the monetary '
  'consideration is not substantial, whichever is higher. Transfers under the '
  'Comprehensive Agrarian Reform Law (RA 6657) are exempt. The Register of Deeds '
  'requires proof of payment before registering a deed, the provincial assessor '
  'before issuing a new tax declaration, and notaries public furnish the '
  'provincial treasurer a copy of the deed within 30 days of notarization. The '
  'seller, donor, transferor, executor or administrator pays the tax within 60 '
  'days of the execution of the deed or of the decedent’s death.',
  'transfer tax on selling land how much half of one percent 60 days who pays')

A('435', 'The professional tax', 'XXXXIV',
  'A province may levy an annual professional tax on each person practising a '
  'profession requiring government examination, in an amount the sangguniang '
  'panlalawigan sets but not exceeding ₱1,300; the sangguniang panlalawigan may '
  'raise that ceiling once every 3 years based on the past 3-year average of the '
  'consumer price index published by the PSA. It is paid to the province where '
  'the professional practises or, if practising in several places, keeps a '
  'principal office, on or before 31 January; a person who begins to practise '
  'after January pays the full tax before starting. Having paid it, the '
  'professional may practise anywhere in the Philippines without any other '
  'national or local tax, licence or fee for that practice. Employers must '
  'require payment before employment and annually after. Professionals employed '
  'exclusively in government are exempt.',
  'professional tax ptr how much lawyer doctor engineer nurse 1300 when to pay')

A('436', 'The amusement tax', 'XXXXIV',
  'A province may levy an amusement tax on the proprietors, lessees or operators '
  'of theatres, cinemas, concert halls, circuses, boxing stadia and other places '
  'of amusement at not more than 10% of the gross receipts from admission fees. '
  'For theatres and cinemas the tax is withheld and paid to the provincial '
  'treasurer before the receipts are divided with film distributors. Operas, '
  'concerts, dramas, recitals, painting and art exhibitions, flower shows, '
  'musical programs and literary and oratorical presentations are exempt, except '
  'pop, rock or similar concerts. The proceeds are shared equally by the province '
  'and the municipality where the place of amusement is located.',
  'amusement tax cinema movie theatre boxing concert how much 10 percent exempt')

A('437', 'Annual fixed tax on delivery trucks and vans', 'XXXXIV',
  'A province may levy an annual fixed tax of not more than ₱2,200 on every truck, '
  'van or vehicle used by manufacturers, producers, wholesalers, dealers or '
  'retailers to deliver or distribute sweetened beverages, tobacco products and '
  'other products the sangguniang panlalawigan determines to sales outlets or '
  'consumers within the province, and a higher tax of not more than ₱6,600 on '
  'every vehicle that carries, wholly or partly, alcohol products such as '
  'distilled spirits, wines and fermented liquors. Those businesses are exempt '
  'from the tax on peddlers. The sangguniang panlalawigan may raise the tax once '
  'every 3 years under MFBM guidelines using the consumer price index.',
  'delivery truck van tax how much 2200 6600 distributor beverages alcohol')

A('439', 'Municipal tax on businesses', 'XXXXV',
  'A municipality may impose a graduated tax on businesses. On manufacturers, '
  'assemblers, repackers, processors, brewers, distillers and the like the tax '
  'runs from ₱165 a year on gross sales of less than ₱10,000 up to ₱24,375 on '
  '₱5,000,000 to less than ₱6,500,000, and not more than 37½% of 1% on ₱6,500,000 '
  'or more. On wholesalers, distributors and dealers it runs from ₱18 up to not '
  'more than 37½% of 1% on ₱2,000,000 or more. Exporters and dealers in essential '
  'commodities such as rice, corn, cooking oil, medicine, farm inputs, school '
  'supplies and cement pay not more than half of those rates. On retailers '
  'the rate is 2% on gross sales of less than ₱400,000 and 1% on more than '
  '₱400,000; barangays have the exclusive power to tax gross sales of ₱80,000 or '
  'less in cities and ₱50,000 or less in municipalities. On contractors the tax '
  'runs from ₱27.50 a year on less than ₱5,000 up to not more than 50% of 1% on '
  '₱2,000,000 or more. Banks and other financial institutions, excluding duly '
  'registered Islamic banks, pay not more than 50% of 1% of gross receipts; '
  'peddlers not more than ₱50 a year; and a business subject to excise, VAT or '
  'percentage tax not more than 2% of gross sales.',
  'business tax how much does a store pay permit retailer manufacturer contractor '
  'gross sales rate wholesaler peddler')

A('445', 'Situs of the tax on business', 'XXXXV',
  'A business with a branch or sales outlet records the sale there and pays the '
  'tax to the municipality where the branch or outlet is located. Where there is '
  'no branch or outlet where the sale is made, the sale is recorded in the '
  'principal office and the tax is paid there. For manufacturers, assemblers, '
  'contractors, producers and exporters with factories, project offices, plants '
  'or plantations, 30% of all sales recorded in the principal office is taxable '
  'where the principal office is located and 70% where the factory, project '
  'office, plant or plantation is located. Where the plantation and the factory '
  'are in different places, the 70% is split 60% to the factory’s locality and '
  '40% to the plantation’s; with several factories or plantations it is '
  'prorated by volume of production. The allocation applies whether or not sales '
  'are made where the factory is located.',
  'which municipality do i pay business tax to branch factory 30 70 split situs')

A('441', 'Payment of business taxes', 'XXXXV',
  'Business taxes are payable for every separate or distinct establishment or '
  'place where the business is conducted, and one line of business does not '
  'become exempt by being conducted with another for which the tax has been '
  'paid. A person running 2 or more businesses at the same rate is taxed on '
  'their combined gross sales; businesses at different rates report their gross '
  'sales separately. Unless the Code provides otherwise, local taxes are paid '
  'within the first 20 days of January or of each subsequent quarter, and the '
  'sanggunian may, for a justifiable reason, extend the time of payment without '
  'surcharge or penalty for not more than 6 months (see also art. 462).',
  'when to pay business tax deadline january 20 quarterly extension')

A('447', 'Barangay taxes and fees', 'XXXXVII',
  'A barangay may levy, for its exclusive benefit, a tax of not more than 1% of '
  'gross sales on stores or retailers with fixed business establishments whose '
  'gross sales for the preceding year were ₱50,000 or less in a city or ₱30,000 '
  'or less in a municipality; reasonable service fees for the use of '
  'barangay-owned properties or facilities such as palay, copra or tobacco '
  'dryers; a reasonable barangay clearance fee; and reasonable fees on commercial '
  'breeding of fighting cocks, cockpits and cockfights, places of recreation '
  'charging admission fees, billboards, signboards and outdoor advertisements. No '
  'city or municipality may issue a business licence or permit without a barangay '
  'clearance; the barangay acts on the application within 7 working days, and if '
  'it does not, the city or municipality may issue the permit.',
  'what taxes can a barangay collect sari sari store tax barangay clearance fee '
  'how much 7 working days')

A('452', 'The community tax', 'XXXXIX',
  'A city or municipality may levy a community tax. Every inhabitant 18 years or '
  'over who has been regularly employed on a wage or salary basis for at least '
  '30 consecutive working days in a calendar year, or is engaged in business or '
  'occupation, or owns real property with an aggregate assessed value of ₱1,000 '
  'or more, or is required by law to file an income tax return, pays an annual '
  'community tax of ₱20 plus ₱1 for every ₱1,000 of income from business, '
  'profession or property, the additional tax not exceeding ₱5,000. For a '
  'husband and wife the additional tax is based on their total property and '
  'earnings. A corporation pays ₱1,000 plus ₱5 for every ₱5,000 of real property '
  'and of gross receipts, the additional tax not exceeding ₱10,000 (see also '
  'art. 453).',
  'cedula community tax certificate how much does it cost 20 pesos where to get '
  'sedula')

A('456', 'When the community tax is paid', 'XXXXIX',
  'The community tax accrues on 1 January of each year and is paid not later '
  'than the last day of February. A person who reaches 18 or loses an exemption '
  'on or before the last day of June is liable for that year, and one who does '
  'so on or before the last day of March has 20 days to pay without becoming '
  'delinquent; a person who reaches 18, comes to reside in the Philippines or '
  'ceases to be exempt on or after 1 July is not liable for that year. The same '
  'dates apply to newly organized corporations. An unpaid community tax bears '
  'interest of 24% a year from the due date until paid.',
  'cedula deadline when to pay community tax february interest penalty late')

A('454', 'Exemption from the community tax', 'XXXXIX',
  'Diplomatic and consular representatives, and transient visitors whose stay in '
  'the Philippines does not exceed 3 months, are exempt from the community tax.',
  'who is exempt from cedula community tax diplomat tourist')

A('463', 'Surcharge and interest on unpaid local taxes', 'XXXXX',
  'The sanggunian may impose a surcharge of not more than 25% of the amount of '
  'taxes, fees or charges not paid on time, plus interest of not more than 2% a '
  'month on the unpaid amount including the surcharge, until fully paid, but in '
  'no case may the total interest exceed 36 months.',
  'penalty for late payment of local tax surcharge interest 25 percent how much '
  'maximum')

# ------------------------------------------------ real property tax ----
A('499', 'Declaration of real property by the owner', 'XXXXXVI',
  'Every person owning or administering real property, including improvements, '
  'files with the provincial or city assessor a sworn statement of its true '
  'value, which is its current and fair market value as determined by the '
  'declarant, once every 3 years during the period from 1 January to 30 June. A '
  'person acquiring real property or making an improvement files a sworn '
  'statement of its true value within 60 days after the acquisition, or upon '
  'completion or occupancy of the improvement, whichever comes earlier (see also '
  'art. 500).',
  'tax declaration how to declare property 60 days sworn statement every three '
  'years')

A('512', 'Classes of real property for assessment', 'XXXXXVI',
  'For assessment, real property is classified as residential, agricultural, '
  'commercial, industrial, mineral or special. Special classes are lands, '
  'buildings and other improvements actually, directly and exclusively used for '
  'hospitals, cultural or scientific purposes, and those owned and used by local '
  'water districts and GOCCs rendering essential public services in the supply '
  'and distribution of water or the generation and transmission of electric '
  'power (see also art. 513).',
  'classification of land residential agricultural commercial industrial special '
  'class')

A('515', 'Assessment levels', 'XXXXXVI',
  'Assessment levels are fixed by ordinance of the sangguniang panlalawigan or '
  'sangguniang panlungsod and may not exceed: for land, 20% residential, 40% '
  'agricultural, 50% commercial, industrial and mineral, and 20% timberland. For '
  'a residential building the level runs from 0% where the fair market value is '
  'less than ₱175,000 up to 60% where it is more than ₱10,000,000; agricultural '
  'buildings 25% to 50%; commercial and industrial buildings 30% to 80%; and '
  'timberland 45% to 70%. Machinery is assessed at 50% residential, 40% '
  'agricultural and 80% commercial and industrial. Special classes are assessed '
  'at 15% for cultural, scientific and hospital use and 10% for local water '
  'districts and GOCCs supplying water or power.',
  'assessment level how is my property assessed percentage residential '
  'agricultural commercial machinery')

A('516', 'General revision of assessments', 'XXXXXVI',
  'The province or city undertakes a general revision of real property '
  'assessments within 2 years after the effectivity of these Rules and every 3 '
  'years after. Before any general revision, the provincial and city assessors '
  'prepare a schedule of fair market values for enactment by ordinance of the '
  'sanggunian, published in a newspaper of general circulation or, where there '
  'is none, posted in the provincial capitol or city hall and 2 other '
  'conspicuous public places (see also art. 509).',
  'revaluation reassessment how often three years schedule of market values')

A('530', 'Rates of the basic real property tax', 'XXXXXVIII',
  'A province or city fixes a uniform rate of basic real property tax for its '
  'locality: a province at not more than 1% of the assessed value of real '
  'property, and a city at not more than 2%.',
  'amilyar real property tax rate how much 1 percent 2 percent province city')

A('531', 'Exemptions from the real property tax', 'XXXXXVIII',
  'Exempt from the real property tax are: real property owned by the Republic or '
  'any of its political subdivisions, including the BARMM, except where its '
  'beneficial use has been granted to a taxable person; charitable institutions, '
  'churches, parsonages or convents, mosques, non-profit or religious cemeteries '
  'and all lands, buildings and improvements actually, directly and exclusively '
  'used for religious, charitable or educational purposes, including orphanages, '
  'madaris and Tahfidz Al-Qur’an institutions; machinery and equipment actually, '
  'directly and exclusively used by local water districts and GOCCs supplying '
  'water or power; real property owned by duly registered cooperatives; '
  'machinery and equipment for pollution control and environmental protection; '
  'lands certified as ancestral domains, except portions used for large-scale '
  'agriculture, commercial, forest plantation or residential purposes or titled '
  'by private persons; and lands the Chief Minister or the sanggunian declares '
  'inaccessible to the owner by force majeure, civil disturbance, calamity or '
  'armed conflict, for not longer than 1 year unless extended.',
  'who does not pay amilyar exempt church mosque madrasah school cooperative '
  'government property ancestral domain')

A('533', 'The additional levy for the Special Education Fund', 'XXXXXIX',
  'A province or city may levy an annual tax of 1% on the assessed value of real '
  'property in addition to the basic real property tax, the proceeds of which '
  'accrue exclusively to the Special Education Fund.',
  'sef additional 1 percent real property tax education fund amilyar')

A('534', 'The additional ad valorem tax on idle lands', 'XXXXXIX',
  'A province or city may levy an annual tax on idle lands at not more than 5% '
  'of the assessed value of the property, in addition to the basic real '
  'property tax.',
  'idle land tax vacant lot unused 5 percent')

A('535', 'What counts as idle land', 'XXXXXIX',
  'Idle lands include agricultural lands of more than 1 hectare suitable for '
  'cultivation, dairying, inland fishery or other agricultural uses, half of '
  'which remain uncultivated or unimproved; land planted to permanent or '
  'perennial crops with at least 50 trees to a hectare, and land actually used '
  'for grazing, are not idle. Lands other than agricultural of more than 1,000 '
  'square meters, half of which remain unutilized or unimproved, are idle, as '
  'are residential lots in approved subdivisions regardless of area. A province '
  'or city may exempt idle lands where force majeure, civil disturbance, natural '
  'calamity or a similar cause prevents the owner from using them (see also '
  'art. 536).',
  'what is idle land definition hectare 1000 square meters subdivision lot')

A('538', 'The special levy on lands benefited by a public work', 'XXXXXIX',
  'A province, city or municipality may impose a special levy on lands within '
  'its jurisdiction especially benefited by public works projects or '
  'improvements it funded, at not more than 60% of the actual cost of the '
  'projects including the cost of acquiring land. The levy does not apply to '
  'lands exempt from the basic real property tax or to the remainder of land '
  'portions of which were donated to the unit for the project. It is paid in '
  'annual instalments over not less than 5 nor more than 10 years (see also '
  'art. 541).',
  'special assessment levy road drainage project who pays 60 percent benefited')

A('548', 'When the real property tax is paid', 'XXXXXX',
  'The real property tax accrues on 1 January and from that date is a lien on '
  'the property superior to any other lien, mortgage or encumbrance (see also '
  'art. 544). The basic real property tax and the Special Education Fund tax may '
  'be paid without interest in 4 equal instalments due on or before 31 March, '
  '30 June, 30 September and 31 December; the special levy is paid as the '
  'sanggunian’s ordinance provides. Payments are applied first to prior years’ '
  'delinquencies, interest and penalties before being credited to the current '
  'period.',
  'amilyar deadline when to pay real property tax installment quarterly march 31')

A('549', 'Discount for advance and prompt payment', 'XXXXXX',
  'Where the basic real property tax and the Special Education Fund tax are paid '
  'in advance in accordance with the prescribed schedule of payment, the '
  'sanggunian may grant a discount of not more than 20% of the annual tax due.',
  'discount for early payment of amilyar how much 20 percent advance')

A('553', 'Interest on unpaid real property tax', 'XXXXXX',
  'Failure to pay the basic real property tax or any other tax on real property '
  'when due subjects the taxpayer to interest of 2% a month on the unpaid amount '
  'until fully paid, but the total interest may not exceed 36 months. This is '
  'without prejudice to Shari’ah-compliant alternatives for unpaid taxes and '
  'late payments.',
  'penalty for late amilyar interest 2 percent per month maximum 36 months')

A('569', 'Distribution of the proceeds of the basic real property tax', 'XXXXXXI',
  'The proceeds of the basic real property tax collected by a province are '
  'shared 35% to the province, 40% to the municipality where the property is '
  'located and 25% to the barangay where it is located. Where a city collects, '
  '70% goes to the city and 30% to its component barangays, of which 50% goes to '
  'the barangay where the property is located and 50% equally to all component '
  'barangays. Each barangay’s share is released directly to the barangay '
  'treasurer quarterly, within 5 days after the end of each quarter, free of any '
  'lien or holdback.',
  'where does amilyar go how is real property tax shared barangay share '
  'percentage')

# ------------------------------------------- the local budget process ----
A('611', 'Treasurer’s statement and budget proposals by 15 July', 'XXXXXXX',
  'On or before 15 July of each year, the local treasurer submits to the local '
  'chief executive a certified statement covering the income and expenditures of '
  'the preceding fiscal year, the actual income and expenditures of the first 2 '
  'quarters of the current year, and the estimated income and expenditures for '
  'the last 2 quarters. Heads of departments and offices submit their budget '
  'proposals to the local chief executive by the same date (see also art. 613), '
  'and the local chief executive then prepares the executive budget for the '
  'ensuing year (art. 614).',
  'budget calendar deadlines july 15 when is the budget prepared')

A('618', 'Failure to enact the annual budget', 'XXXXXXX',
  'The sanggunian enacts the annual budget on or before the end of the current '
  'fiscal year (see also art. 615). If it has not passed the appropriations '
  'ordinance by the start of the new fiscal year, it keeps holding sessions, '
  'without additional pay and with no other business, until it does. If it still '
  'fails after 90 days from the start of the fiscal year, the preceding year’s '
  'ordinance is deemed reenacted until the new one is passed, but only the '
  'appropriations for salaries and wages of existing positions, statutory and '
  'contractual obligations and essential operating expenses. No supplemental '
  'appropriations ordinance may be passed in place of the annual one.',
  'reenacted budget what happens if the budget is not passed on time deadline 90 '
  'days')

A('621', 'Review of the annual budget', 'XXXXXXX',
  'The MFBM reviews the annual and supplemental appropriation ordinances of '
  'provinces, highly urbanized cities and independent component cities, and '
  'copies the MILG on its review. If it takes no action within 90 days of '
  'receipt, the ordinance is deemed reviewed in accordance with law and stays in '
  'full force; within that period it may declare the ordinance inoperative in '
  'whole or in part. The sangguniang panlalawigan reviews those of component '
  'cities and municipalities on the same 90-day terms (art. 622). A barangay '
  'budget is furnished to the sangguniang panlungsod or bayan within 10 days of '
  'approval and reviewed within 60 days (art. 628).',
  'who reviews the budget how long 90 days deemed approved barangay budget review '
  '60 days mfbm')

A('619', 'Budgetary requirements', 'XXXXXXX',
  'Every local budget must meet these requirements: total appropriations may not '
  'exceed estimated income; appropriations for debt service may not exceed 20% of '
  'regular income; provinces, cities and municipalities give each component '
  'barangay aid of not less than ₱1,000; 5% of estimated revenue from regular '
  'sources is set aside as a lump sum for unforeseen expenditures from '
  'calamities; no less than 20% of the annual National Tax Allotment is '
  'appropriated for development projects; at least 5% of the annual budget goes '
  'to gender and development; and at least 1% each goes to programs for senior '
  'citizens, for persons with disabilities, for the local councils for the '
  'protection of children, and for the maintenance of local roads.',
  '20 percent development fund nta ira calamity fund 5 percent gad budget senior '
  'citizen pwd children 1 percent mandatory allocations aid to barangay debt '
  'service limit')

A('620', 'Limits on personnel services and discretionary funds', 'XXXXXXX',
  'Total appropriations for personnel services in 1 fiscal year may not exceed '
  '45% for first to third class provinces, cities and municipalities, and 55% for '
  'fourth class or lower, of the total annual income from regular sources '
  'realized in the preceding fiscal year; personnel of public utilities and '
  'economic enterprises are charged to their own budgets and left out of the '
  'computation. New positions and salary increases may not be made retroactive. '
  'The local chief executive’s discretionary funds may not exceed 2% of the '
  'actual receipts from the basic real property tax in the preceding calendar '
  'year, and are disbursed only for public purposes supported by appropriate '
  'vouchers.',
  'personal services cap limit 45 percent 55 percent salaries budget ceiling '
  'discretionary fund mayor 2 percent')

A('626', 'The barangay budget', 'XXXXXXXI',
  'On or before 15 September, the barangay treasurer submits to the punong '
  'barangay a statement of estimated income and expenditures for the ensuing '
  'year (see also art. 625). The punong barangay then prepares the barangay '
  'budget and submits it to the sangguniang barangay for enactment. Total '
  'appropriations for personnel services may not exceed 55% of the total annual '
  'income actually realized from local sources in the preceding fiscal year, and '
  'the barangay budget is subject to the same requirements and limitations as '
  'other local budgets. 10% of the barangay’s general fund is set aside for the '
  'sangguniang kabataan (art. 624).',
  'barangay budget deadline september 10 percent sk personal services 55 percent')

A('629', 'Barangay financial procedures and the treasurer’s direct purchases', 'XXXXXXXI',
  'The barangay treasurer issues official receipts for all collections and '
  'deposits them with the city or municipal treasury or the barangay’s depository '
  'account within 5 days. The sangguniang barangay may authorize the treasurer to '
  'make direct purchases of not more than ₱1,000 at any time for the ordinary and '
  'essential needs of the barangay, and the petty cash the treasurer holds may '
  'not exceed 20% of the funds available to the credit of the barangay treasury.',
  'barangay treasurer purchase limit 1000 petty cash 20 percent buying supplies')

A('658', 'Procurement and the Bids and Awards Committee', 'XXXXXXXIII',
  'Local procurement of goods is through competitive public bidding, and no '
  'local government unit may enter into an agreement contrary to the Government '
  'Procurement Reform Act, RA 9184 (see also art. 650). Every province, city, '
  'municipality and barangay has a Bids and Awards Committee under RA 9184 and '
  'its rules. Its members hold plantilla positions, and none may be the local '
  'chief executive or another elective official, the official who approves '
  'procurement contracts, or the chief accountant or accounting staff, unless '
  'the accounting office is the end-user.',
  'bidding procurement bac who can sit rules ra 9184 purchase')

A('666', 'Disposal of unserviceable property', 'XXXXXXXIII',
  'Property that has become unserviceable or is no longer needed is inspected '
  'and appraised by the auditor or the COA; if valueless it is destroyed in the '
  'inspector’s presence, and if valuable it is sold at public auction to the '
  'highest bidder. Notice of the auction is posted in at least 3 conspicuous '
  'places, and where the acquisition cost exceeds ₱100,000 it is also published '
  'at least 2 times in a newspaper of general circulation. Property may also be '
  'sold privately, with COA approval where its cost exceeds ₱50,000 and always '
  'for real property (see also art. 667), or transferred without cost to another '
  'government office or local government unit with the sanggunian’s approval '
  '(art. 668).',
  'dispose sell old equipment vehicle unserviceable auction threshold 50000 '
  '100000')

# ---------------------------------------------- transitory provisions ----
A('684', 'The Devolution Committee', 'XXXXXXXVI',
  'Within 1 month after these Rules are approved, the Chief Minister convenes a '
  'Devolution Committee chaired by the Senior Minister, with the Minister of the '
  'Interior and Local Government as vice-chair, the Cabinet, the chair of the '
  'Parliament’s Committee on Local Government and 5 Members appointed by the '
  'Speaker, and 1 representative each of provinces, municipalities and '
  'barangays. It supervises the transfer of devolved powers, properties, assets '
  'and liabilities to the local government units; its technical working group '
  'submits a capacity assessment within 6 months and a devolution plan within '
  'the next 3 months. An initial ₱10,000,000, charged against the '
  'appropriations of the Office of the Chief Minister, is allotted to it.',
  'devolution committee who oversees transfer budget 10 million')

A('690', 'Rules that start only with the May 2028 elections', 'XXXXXXXVI',
  'The Code’s anti-dynasty and mandatory training provisions (Sections 43 and '
  '45(g) of the Code) apply only starting from the May 2028 elections.',
  'anti dynasty when does it start is it in effect yet 2028 mandatory training '
  'political dynasty')

A('691', 'The Special Geographic Area and its 8 municipalities', 'XXXXXXXVI',
  'The Special Geographic Area is the 63 barangays in Pikit, Pigkawayan, Carmen, '
  'Kabacan, Midsayap and Aleosan, all of the Province of Cotabato, that voted for '
  'inclusion in the Bangsamoro Autonomous Region, now constituted into municipalities '
  'under BAA 41 to 48. The 8 new municipalities, as a cluster, constitute the '
  'Special Geographic Area under the general supervision of the Chief Minister. '
  'Pending a new province, the Special Geographic Area Development Authority is '
  'reorganized as an inter-municipal body attached to the Office of the Chief '
  'Minister, governed by a board of all the SGA mayors and the Bangsamoro '
  'ministers, chaired by the Senior Minister, without prejudice to the autonomy '
  'of the municipalities and barangays.',
  'sga special geographic area how many barangays 63 cotabato which municipalities '
  'pikit eight new municipalities baa 41 48 sgada')

A('692', 'Taxation in the Special Geographic Area', 'XXXXXXXVI',
  'Until a new province is constituted, the municipalities of the Special '
  'Geographic Area may, by tax ordinance, levy and collect the real property tax '
  'and the professional tax. Their initial rates may not be higher than those '
  'already prevailing in these areas before their inclusion in the BARMM, and may '
  'later be adjusted under the Code.',
  'sga taxes who collects real property professional tax no province yet')

A('696', 'Effectivity of these Rules', 'XXXXXXXVI',
  'These Rules take effect 15 days after their publication in the Bangsamoro '
  'Gazette. They were promulgated on 30 September 2025.',
  'when did the irr take effect effectivity date published gazette 15 days')

out = {
    'name': 'Implementing Rules and Regulations of the Bangsamoro Local Governance Code of 2023',
    'act': 49,
    'promulgated': '2025-09-30',
    'source': {
        'label': 'Implementing Rules and Regulations of the BLGC of 2023 (Bangsamoro Autonomy Act 49)',
        'href': 'https://parliament.bangsamoro.gov.ph/bta-acts/an-act-providing-for-the-bangsamoro-local-governance-code/',
    },
    'note': (
        'The operative articles of the IRR of the Bangsamoro Local Governance Code, '
        'written out with their figures. It is 696 Articles promulgated on 30 '
        'September 2025; these are the ones that add a procedure, a deadline or a '
        'table to what the Code itself says. Article numbering is the IRR’s own and '
        'does not correspond to the Code’s section numbering. Where an article and '
        'the Code disagree, the Code prevails.'
    ),
    'articles': ARTICLES,
}

seen = {}
for a in ARTICLES:
    if a['n'] in seen:
        raise SystemExit(f"duplicate article {a['n']}")
    seen[a['n']] = True
    if not a['rule'] or not a['heading']:
        raise SystemExit(f"article {a['n']} is missing its rule or heading")

dest = pathlib.Path(__file__).resolve().parents[1] / 'blgc-irr.json'
dest.write_text(json.dumps(out, indent='\t', ensure_ascii=False) + '\n')
print(f"{len(ARTICLES)} articles -> {dest}")
print(f"{dest.stat().st_size/1024:.0f} KB")
