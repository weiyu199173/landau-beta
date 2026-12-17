// Course prose remains the plain-text fallback and the stable key for saved notes.
(function(){
 const tex=String.raw;
 const exact={
 "P/P₀ = (a₀/a)⁵":"\\frac{P}{P_0}=\\left(\\frac{a_0}{a}\\right)^5",
 "νᵣ/νₑ = √(fₑ/fᵣ)":"\\frac{\\nu_r}{\\nu_e}=\\sqrt{\\frac{f(r_e)}{f(r_r)}}",
 "S′ = λ²S":"S'_{\\rm bulk}=\\lambda^2 S_{\\rm bulk}",
 "ε = λ/L":"\\varepsilon=\\frac{\\lambda}{L}",
 "ε = (a/r)²":"\\varepsilon=(a/r)^2",
 "dU/dt = −Pₒᵤₜ − Pₘ":"\\frac{dU}{dt}=-P_{\\rm out}-P_{\\rm matter}",
 "Eₓ = −∂ₓφ − ∂ₜAₓ":"E_x=-\\partial_x\\phi-\\partial_t A_x",
 "vᵍ = k/√(k²+m²)":"v_g=\\frac{k}{\\sqrt{k^2+m^2}}",
 "Δs² = Δt² − Δx²":"\\Delta s^2=\\Delta t^2-\\Delta x^2",
 "S = R²(α+β+γ−π)":"S=R^2(\\alpha+\\beta+\\gamma-\\pi)",
 "ΔLₓ − ΔLᵧ = hL":"\\Delta L_x-\\Delta L_y=hL",
 "q = (1+3w)/2":"q=\\frac{1+3w}{2}",
 "ρᵣ/ρₘ = aₑq/a":"\\frac{\\rho_r}{\\rho_m}=\\frac{a_{\\rm eq}}a",
 "1 + z = a₀/aₑ":"1+z=\\frac{a_0}{a_e}",
 "S = kᵦA/(4ℓₚ²)":"S=\\frac{k_B A}{4\\ell_P^2}",
 "K = 48M²/r⁶":"K=\\frac{48M^2}{r^6}",
 "V ∝ (1−rₛ/r)/r²":"V\\propto\\frac{1-r_s/r}{r^2}",
 "ν∞/νₑ = √(1−rₛ/r)":"\\frac{\\nu_\\infty}{\\nu_e}=\\sqrt{1-r_s/r}",
 "α ≈ 4GM/(bc²)":"\\alpha\\simeq\\frac{4GM}{bc^2}",
 "f(r) = 1 − rₛ/r":"f(r)=1-r_s/r",
 "κ = 8πG/c⁴":"\\kappa=8\\pi G/c^4",
 "∇ᵃGₐᵦ = 0":"\\nabla^a G_{ab}=0",
 "ℛ = 2/R²":"\\mathcal R=2/R^2",
 "N = d²(d²−1)/12":"N=\\frac{d^2(d^2-1)}{12}",
 "Δα = S/R²":"\\Delta\\alpha=S/R^2",
 "s = Rθ":"s=R\\theta",
 "Γᶿᵣθ = 1/r":"\\Gamma^\\theta_{r\\theta}=1/r",
 "ω(v) = ωᵢvⁱ":"\\omega(v)=\\omega_i v^i",
 "ds² = dr² + r²dθ²":"ds^2=dr^2+r^2d\\theta^2",
 "θᶜ ≈ 1/γ":"\\theta_{\\rm c}\\sim\\frac{1}{\\gamma}",
 "⟨P⟩ = q²A²ω⁴/(3c³)":"\\langle P\\rangle=\\frac{q^2 A^2\\omega^4}{3c^3}",
 "⟨Sₓ⟩/(c⟨u⟩) = (1−r²)/(1+r²)":"\\frac{\\langle S_x\\rangle}{c\\langle u\\rangle}=\\frac{1-r^2}{1+r^2}",
 "ℒ = (E² − B²)/(8π)":"\\mathcal L_{\\rm field}=\\frac{E^2-B^2}{8\\pi}",
 "E′² − B′² = E² − B²":"{E'}^2-{B'}^2=E^2-B^2",
 "PΩ(θ)/PΩ(90°) = sin²θ":"\\frac{dP/d\\Omega(\\theta)}{(dP/d\\Omega)_{\\max}}=\\sin^2\\theta",
 "tᵣ = t − R/c":"t_r=t-\\frac{R}{c}",
 "U = LI²/(2c²)":"U=\\frac{LI^2}{2c^2}",
 "B/Bₛ 分段取 x 或 1/x":"\\frac{B}{B_s}=\\begin{cases}x&0\\le x\\le1\\\\1/x&x>1\\end{cases}",
 "B(z)/B(0) = (1+u²)⁻³ᐟ²":"\\frac{B(z)}{B(0)}=(1+u^2)^{-3/2}",
 "I = n abs(q) A vᴅ":"I=n\\lvert q\\rvert A v_d",
 "∇·A + (1/c)∂φ/∂t = 0":"\\nabla\\cdot\\mathbf A+\\frac1c\\frac{\\partial\\phi}{\\partial t}=0",
 "E = −∇φ − (1/c)∂A/∂t":"\\mathbf E=-\\nabla\\phi-\\frac1c\\frac{\\partial\\mathbf A}{\\partial t}",
 "S = c(E × B)/(4π)":"\\mathbf S=\\frac{c}{4\\pi}\\mathbf E\\times\\mathbf B",
 "B = k̂ × E":"\\mathbf B=\\hat{\\mathbf k}\\times\\mathbf E",
 "∂ρ/∂t + ∇·J = 0":"\\partial_t\\rho+\\nabla\\cdot\\mathbf J=0",
 "ε = −(1/c) dΦᵦ/dt":"\\mathcal E=-\\frac1c\\frac{d\\Phi_B}{dt}",
 "Iᴅ = (1/4π) dΦᴇ/dt":"I_{\\rm D}=\\frac{1}{4\\pi}\\frac{d\\Phi_E}{dt}",
 "Φᵦ = BS cos θ":"\\Phi_B=BS\\cos\\theta",
 "Φ = 4πr²E = 4πq":"\\Phi=4\\pi r^2 E=4\\pi q",
 "Eₓ(0) = 1 − q":"E_x(0)=1-q",
 "F = q²/r²":"F=\\frac{q^2}{r^2}",
 "M² = (E₁+E₂)² − (p₁+p₂)²":"M^2=(E_1+E_2)^2-(p_1+p_2)^2\\quad(c=1)",
 "a/a₀ = ρ/(ρ+p)":"\\frac{a}{a_0}=\\frac{\\rho}{\\rho+p}",
 "P/P₀ = (a/a₀)²":"\\frac{P}{P_0}=\\left(\\frac{a}{a_0}\\right)^2",
 "T⁰⁰ = (ρ+p)γ² − p":"T^{00}=(\\rho+p)\\gamma^2-p",
 "L/(mc²) = −√(1−β²) ≈ −1 + β²/2":"\\frac{L}{mc^2}=-\\sqrt{1-\\beta^2}\\approx-1+\\frac{\\beta^2}{2}",
 "dQ/dt = I左 − I右":"\\frac{dQ}{dt}=I_{\\rm L}-I_{\\rm R}",
 "I/B² = 1 − r²，r = E/(cB)":"\\frac{I}{B^2}=1-r^2,\\qquad r=\\frac{E}{cB}",
 "Eₓ = −∂ₓφ − ∂ₜAₓ = (1+a) − a":"E_x=-\\partial_x\\phi-\\partial_t A_x=(1+a)-a",
 "ρ = γρ₀，V = V₀/γ，Q = ρ₀V₀":"\\rho=\\gamma\\rho_0,\\quad V=V_0/\\gamma,\\quad Q=\\rho_0 V_0",
 "E′ᵧ = −γvB，B′𝓏 = γB":"E'_y=-\\gamma vB,\\qquad B'_z=\\gamma B",
 "v/c = u/√(1+u²)，u = αt/c":"\\frac vc=\\frac{u}{\\sqrt{1+u^2}},\\qquad u=\\frac{\\alpha t}{c}",
 "M = 2γm":"M=2\\gamma m",
 "Mᵢ − M𝒻 = E光/c²":"M_i-M_f=\\frac{E_{\\rm rad}}{c^2}",
 "E² = p²c² + m²c⁴":"E^2=p^2c^2+m^2c^4",
 "U⁰/c = γ，U¹/c = γβ":"\\frac{U^0}{c}=\\gamma,\\quad\\frac{U^1}{c}=\\gamma\\beta",
 "A₁ = −A¹，Aμ A^μ = 9 − (A¹)²":"A_1=-A^1,\\qquad A_\\mu A^\\mu=9-(A^1)^2",
 "s² = c²Δt² − Δx²":"s^2=c^2\\Delta t^2-\\Delta x^2",
 "u/c = (b+0.6)/(1+0.6b)":"\\frac uc=\\frac{b+0.6}{1+0.6b}",
 "x′ = γ(x−βct)，ct′ = γ(ct−βx)":"x'=\\gamma(x-\\beta ct),\\qquad ct'=\\gamma(ct-\\beta x)",
 "L = L₀√(1−β²)":"L=L_0\\sqrt{1-\\beta^2}",
 "Δt = Δτ/√(1−β²)":"\\Delta t=\\frac{\\Delta\\tau}{\\sqrt{1-\\beta^2}}",
 "Δt′ = −γvΔx/c²":"\\Delta t'=-\\gamma v\\Delta x/c^2",
 "K/E = sin² φ，U/E = cos² φ":"\\frac KE=\\sin^2\\varphi,\\qquad\\frac UE=\\cos^2\\varphi",
 "R(a) = (1+4a²)/(1+a²)":"R(a)=\\frac{1+4a^2}{1+a^2}",
 "exp[−λ(x²+x⁴)] ≈ exp(−λx²)":"e^{-\\lambda(x^2+x^4)}\\approx e^{-\\lambda x^2}",
 "ψₙ(x) ∝ Hₙ(x)e^(−x²/2)":"\\psi_n(x)\\propto H_n(x)e^{-x^2/2}",
 "Pℓ(−x) = (−1)ℓ Pℓ(x)":"P_\\ell(-x)=(-1)^\\ell P_\\ell(x)",
 "G(x,ξ) = min(x,ξ)[1−max(x,ξ)]":"G(x,\\xi)=\\min(x,\\xi)[1-\\max(x,\\xi)]",
 "Iₙ = ∫₀π sin x sin(nx) dx":"I_n=\\int_0^\\pi\\sin x\\sin(nx)\\,dx",
 "u(r,θ) = rⁿ cos(nθ)":"u(r,\\theta)=r^n\\cos(n\\theta)",
 "u = e⁻ᵗ sin x + ½e⁻⁹ᵗ sin 3x":"u=e^{-t}\\sin x+\\tfrac12 e^{-9t}\\sin(3x)",
 "u(x,t) = [f(x−t)+f(x+t)]/2":"u(x,t)=\\frac{f(x-t)+f(x+t)}2",
 "D = B² − AC = −C":"D=B^2-AC=-C",
 "fₐ = minₘ abs(f − 8m)":"f_a=\\min_{m\\in\\mathbb Z}\\lvert f-8m\\rvert",
 "A(k,t) = exp(−k²t)":"A(k,t)=e^{-k^2 t}",
 "F(s) = 1/(s−1)":"F(s)=\\frac{1}{s-1},\\quad\\Re s>1",
 "h(t) = max(0, 2 − abs(t))":"h(t)=\\max(0,2-\\lvert t\\rvert)",
 "F(ω) = 2 sin(aω)/ω":"F(\\omega)=\\frac{2\\sin(a\\omega)}{\\omega}",
 "Sₙ(x) = (4/π) ∑ sin((2k−1)x)/(2k−1)":"S_n(x)=\\frac4\\pi\\sum_{k=1}^n\\frac{\\sin((2k-1)x)}{2k-1}",
 "w = (z−i)/(z+i)":"w=\\frac{z-i}{z+i}",
 "∮ f(z) dz = 2πi ∑ Res f":"\\oint_C f(z)\\,dz=2\\pi i\\sum_{z_j\\ \\mathrm{inside}}\\operatorname{Res}_{z_j}f",
 "1/(1−z) = −∑ₖ₌₁∞ z⁻ᵏ":"\\frac{1}{1-z}=-\\sum_{k=1}^{\\infty}z^{-k}\\quad(\\lvert z\\rvert>1)",
 "∫Ｃ z̄ dz = 1/2 − ia/3":"\\int_C\\bar z\\,dz=\\frac12-\\frac{ia}{3}",
 "J = ∮ p dq / (2π) = E/ω":"J=\\frac{1}{2\\pi}\\oint p\\,dq=\\frac{E}{\\omega}",
 "q(t) = q₀ + p₀t，p(t) = p₀":"q(t)=q_0+p_0t,\\qquad p(t)=p_0",
 "E − H = mu²":"E-H=mu^2",
 "q̇ = p，ṗ = −q，q² + p² = 1":"\\dot q=p,\\qquad\\dot p=-q,\\qquad q^2+p^2=1",
 "H(p) = pv − v² = p²/4":"H(p)=pv-v^2=\\frac{p^2}{4}",
 "J₁ = I₁ω₁，J₂ = I₂ω₂":"J_1=I_1\\omega_1,\\quad J_2=I_2\\omega_2",
 "ω² = 2 + 2 cos θ":"\\omega^2=2+2\\cos\\theta",
 "Δφ = 2h/R":"\\Delta\\varphi=\\frac{2h}{R}",
 "T = mg + mv²/ℓ":"T=mg+\\frac{mv^2}{\\ell}",
 "dA/dt = r v⊥ / 2":"\\frac{dA}{dt}=\\frac{r v_\\perp}{2}",
 "dH/dt = −∂L/∂t = k̇x²/2":"\\frac{dH}{dt}=-\\frac{\\partial L}{\\partial t}=\\frac{\\dot k x^2}{2}",
 "η = t(1−t)[1+a(2t−1)]":"\\eta=t(1-t)[1+a(2t-1)]",
 "ΔS = (π²/T − T)/4":"\\Delta S=\\frac14\\left(\\frac{\\pi^2}{T}-T\\right)",
 "qα(t) = t + α sin(πt)":"q_\\alpha(t)=t+\\alpha\\sin(\\pi t)",
 "U = 1 − cos θ − r² sin² θ / 2":"U=1-\\cos\\theta-\\frac{r^2}{2}\\sin^2\\theta",
 "d/dt (∂L/∂ẋ) = ∂L/∂x":"\\frac{d}{dt}\\frac{\\partial L}{\\partial\\dot x}=\\frac{\\partial L}{\\partial x}",
 "L = T − V ⇒ θ″ = −θ":"L=T-V\\quad\\Rightarrow\\quad\\theta^{\\prime\\prime}=-\\theta",
 "x = q + ut，ẋ = q̇ + u":"x=q+ut,\\qquad \\dot x=\\dot q+u",
 "y = a e⁻ᵗ，y′ + y = 0，y(0) − 2 = a − 2":"y=ae^{-t},\\quad y'+y=0,\\quad y(0)-2=a-2",
 "eⁱᶿ = cos θ + i sin θ":"e^{i\\theta}=\\cos\\theta+i\\sin\\theta",
 "A = 1/√((1−ω²)² + 0.16ω²)":"A=\\frac{1}{\\sqrt{(1-\\omega^2)^2+0.16\\omega^2}}",
 "y″ + y = 0，y = cos t + v₀ sin t":"y''+y=0,\\qquad y=\\cos t+v_0\\sin t",
 "y′ + y = 2 ⇒ (eᵗ y)′ = 2eᵗ":"y'+y=2\\quad\\Rightarrow\\quad(e^t y)'=2e^t",
 "y′ = −y，y(t) = y₀ e⁻ᵗ":"y'=-y,\\qquad y(t)=y_0 e^{-t}",
 "d/da ∫₀ᵃ (a+x) dx = a + 2a":"\\frac{d}{da}\\int_0^a(a+x)\\,dx=a+2a",
 "Φ = v S cos θ = 6 cos θ":"\\Phi=vS\\cos\\theta=6\\cos\\theta",
 "W = ∫Ｃ y dx = a":"W=\\int_C y\\,dx=a",
 "A = ∫₀²π ∫ᵣʳ⁺¹ ρ dρ dθ = π(2r+1)":"A=\\int_0^{2\\pi}\\int_r^{r+1}\\rho\\,d\\rho\\,d\\theta=\\pi(2r+1)",
 "dz/dt = y x′ + x y′ = 3t²":"\\frac{dz}{dt}=y\\,x'+x\\,y'=3t^2",
 "Dᵤf = 3 cos θ + 4 sin θ":"D_{\\mathbf u}f=3\\cos\\theta+4\\sin\\theta",
 "∫₁ᴿ x⁻² dx = 1 − 1/R":"\\int_1^R x^{-2}\\,dx=1-\\frac1R",
 "A(b) = ∫₀ᵇ (x − x²) dx":"A(b)=\\int_0^b(x-x^2)\\,dx",
 "∫ x exp(x) dx = (b−1)exp(b)+1 （0 到 b）":"\\int_0^b xe^x\\,dx=(b-1)e^b+1",
 "∫ 2x cos(x²) dx = sin(b²) （0 到 b）":"\\int_0^b 2x\\cos(x^2)\\,dx=\\sin(b^2)",
 "Sₙ = Σ (k/n)²/n":"S_n=\\frac1n\\sum_{k=1}^n\\left(\\frac{k}{n}\\right)^2",
 "∫ 2t dt = t² + C":"\\int 2t\\,dt=t^2+C",
 "Σ xᵏ = 1/(1−x) (abs(x)＜1)":"\\sum_{k=0}^{\\infty}x^k=\\frac{1}{1-x},\\quad \\lvert x\\rvert<1",
 "Sₙ = 1 − 2⁻ⁿ":"S_n=1-2^{-n}",
 "sin x ≈ x":"\\sin x\\approx x",
 "Pₙ(1) = Σ 1/k!":"P_n(1)=\\sum_{k=0}^{n}\\frac{1}{k!}",
 "f′(a) = 0":"f'(a)=0",
 "(x³)″ = 6x":"\\frac{d^2}{dx^2}x^3=6x",
 "(uv)′ = u′v + uv′":"(uv)'=u'v+uv'",
 "lim (x²−1)/(x−1) = 2":"\\lim_{x\\to1}\\frac{x^2-1}{x-1}=2",
 "T = C√(L/g)":"T=C\\sqrt{\\frac{L}{g}}",
 "v = fλ":"v=f\\lambda",
 "x = 2 cos(πt/2)":"x=2\\cos\\left(\\frac{\\pi t}{2}\\right)",
 "a = v²/r":"a=\\frac{v^2}{r}",
 "v = (4 + u)/3":"v=\\frac{4+u}{3}",
 "v = √(2gh)":"v=\\sqrt{2gh}",
 "N = m(g + a)":"N=m(g+a)",
 "v̄ = Δx/Δt":"\\bar v=\\frac{\\Delta x}{\\Delta t}",
 "W = Fs cos θ":"W=Fs\\cos\\theta",
 "x′ = 3 cos θ + 4 sin θ":"x'=3\\cos\\theta+4\\sin\\theta",
 "Fₓ = F cos θ":"F_x=F\\cos\\theta",
 "(x, y) = (r cos θ, r sin θ)":"(x,y)=(r\\cos\\theta,r\\sin\\theta)",
 "PF₁ + PF₂ = 2a":"PF_1+PF_2=2a",
 "d = √(x² + 16)":"d=\\sqrt{x^2+16}",
 "c² = a² + b² − 2ab cos C":"c^2=a^2+b^2-2ab\\cos C",
 "A² = 25 + 24 cos φ":"A^2=25+24\\cos\\varphi",
 "sin(a+b) = sin a cos b + cos a sin b":"\\sin(a+b)=\\sin a\\cos b+\\cos a\\sin b",
 "P = (cos θ, sin θ)":"P=(\\cos\\theta,\\sin\\theta)",
 "H = 2L/1.5":"H=\\frac{2L}{1.5}",
 "R = 2ˣ/x²":"R=\\frac{2^x}{x^2}",
 "E = 400/r²":"E=\\frac{400}{r^2}",
 "h = 20 − 5(t − 2)²":"h=20-5(t-2)^2",
 "C = 10 + 2.4 max(0, d − 3)":"C=10+2.4\\max(0,d-3)",
 "x = 1/(1 − k)":"x=\\frac{1}{1-k},\\quad k\\ne1",
 'N = 100 × 2ⁿ':tex`N=100\times 2^n`,
 '2ⁿ = 10':'2^n=10',
 'n = log₂ 10 ≈ 3.322':tex`n=\log_2 10\approx3.322`,
 '(x³ − 1)/(x − 1) = x² + x + 1，x ≠ 1':tex`\frac{x^3-1}{x-1}=x^2+x+1,\quad x\ne1`,
 '1/x':tex`\frac{1}{x}`,
 'h(t) = 20 − 5(t − 2)²':'h(t)=20-5(t-2)^2',
 '|L − 500| ≤ 1':tex`\lvert L-500\rvert\le 1`,
 's = v₀² / (2a)':tex`s=\frac{v_0^2}{2a}`,
 's = |v₀|² / (2a)':tex`s=\frac{|v_0|^2}{2a}`,
 '|v₀| / a':tex`\frac{|v_0|}{a}`,'|v₀| / 2':tex`\frac{|v_0|}{2}`,
 '[s(1+h) − s(1)] / h = 2 + h':tex`\frac{s(1+h)-s(1)}{h}=2+h`,
 'u = (u′ + v) / (1 + u′v / c²)':tex`u=\frac{u'+v}{1+u'v/c^2}`,
 '(c + v)/(1 + v/c) = c':tex`\frac{c+v}{1+v/c}=c`,
 'g(x) = f(x − a)':'g(x)=f(x-a)',
 'N = ⌊1 / ε⌋（本实验 ε ≤ 0.5）':tex`N=\left\lfloor\frac1\varepsilon\right\rfloor\quad(\varepsilon\le0.5)`,
 'N = max(1, ⌊1/ε⌋)':tex`N=\max(1,\lfloor 1/\varepsilon\rfloor)`,
 'i(x + iy) = −y + ix':'i(x+iy)=-y+ix',
 'x² + y² = ℓ²':tex`x^2+y^2=\ell^2`,
 'Δf / Δz = exp(−2iθ)':tex`\frac{\Delta f}{\Delta z}=\exp(-2i\theta)`,
 'Δt = d / c':tex`\Delta t=\frac dc`,
 'E = α + β + γ − 180°':tex`E=\alpha+\beta+\gamma-180^\circ`,
 '∇²Φ = 4πGρ':tex`\nabla^2\Phi=4\pi G\rho`,
 'Δm = μ Δx':tex`\Delta m=\mu\,\Delta x`,
 '4πr² dΦ/dr = 4πGM':tex`4\pi r^2\frac{d\Phi}{dr}=4\pi GM`,
 'Σ μv²Δx/2':tex`\sum\frac{\mu v^2\Delta x}{2}`,
 '∫ μv² dx/2':tex`\int\frac{\mu v^2}{2}\,dx`,
 'f(t) = abs(t)':'f(t)=|t|','f(x) = √x':tex`f(x)=\sqrt x`,
 'uₓ=vᵧ':'u_x=v_y','f(z) = z̄':tex`f(z)=\bar z`
 };
 const symbols={'−':'-','′':"'",'₀₀':'_{00}','₀':'_0','ₙ':'_n','⁻²':'^{-2}','²':'^2','³':'^3','⁰':'^0','⁴':'^4','＞':'>','°':'^\\circ '};
 for(const [i,key] of 'ΔΦ∇αβγπμεθℓρ≈≠≤×'.split('').entries())symbols[key]='\\'+'Delta Phi nabla alpha beta gamma pi mu varepsilon theta ell rho approx ne le times'.split(' ')[i]+' ';
 const token=new RegExp(Object.keys(symbols).join('|')+'|sin|cos|exp','g');
 const fixed=Object.keys(exact).sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
 const expression=new RegExp(' *('+fixed+')|[a-zA-Z0-9ΔΦ∇αβγπμεθℓρ≈≠≤×−′₀ₙ⁻²³⁰⁴＞°=+()/|., -]+','gu');
 function runs(s){
  const list=[];
  for(const m of s.matchAll(expression)){
   const raw=m[0].trim();
   if(!raw||(!exact[raw]&&(!/[a-zA-ZΔΦ∇αβγπμεθℓρ²³⁰⁴°=×−]/.test(raw)||/[a-zA-Z]{3}/.test(raw.replace(/sin|cos|exp/g,''))||/L\d-/.test(raw))))continue;
   const code=exact[raw]||raw.replace(token,k=>symbols[k]||'\\'+k+' ');
   list.push({raw,code,start:m.index+m[0].indexOf(raw)});
  }
  return list;
 }
 if(typeof document==='undefined'){module.exports={runs,exact};return}
 if(!window.katex)return;
 function render(root){
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];
  while(walker.nextNode())nodes.push(walker.currentNode);
  for(const node of nodes){
   const p=node.parentElement;
   if(!p||p.closest('.mathRun,svg,textarea,select,input,small,[data-plain-math],[lang=en],a,code'))continue;
   const s=node.data,parts=runs(s);
   if(!parts.length)continue;
   const line=p.closest('[data-readable]');
   if(line&&line.dataset.source==null)line.dataset.source=line.textContent;
   let offset=0;
   const out=document.createDocumentFragment();
   for(const {raw,code,start} of parts){
    const span=document.createElement('span');span.className='mathRun';
    try{katex.render(code,span,{displayMode:p.matches('.eq,.formulaText,.equation>p'),throwOnError:true})}
    catch{continue}
    out.append(s.slice(offset,start),span);offset=start+raw.length;
   }
   if(offset){out.append(s.slice(offset));node.replaceWith(out)}
  }
 }
 window.LandauMath=render;
 const scope='#paper h2,#paper p,#paper summary,#paper .eq,#paper .choices button,#right .insight p,#right .insight details,#me .formulaText,#me .retryArea,#me .meRow:has(.retry)>p';
 const update=()=>document.querySelectorAll(scope).forEach(render);
 const observer=new MutationObserver(records=>{
  if(records.every(r=>r.target.closest?.('svg,#number,#reading,textarea,#saved,[data-plain-math]')))return;
  observer.disconnect();update();watch();
 });
 function watch(){for(const id of ['paper','right','me'])observer.observe(document.getElementById(id),{childList:true,subtree:true})}
 watch();
})();
