using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace TarifyLauncher
{
    internal static class Program
    {
        private const string MutexName = "TarifyOS_GAMS_Sucre_SingleInstance";

        [STAThread]
        private static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            bool createdNew;
            using (Mutex mutex = new Mutex(true, MutexName, out createdNew))
            {
                string appDataDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
                    "TarifyOS-GAMS"
                );
                string dataDir = Path.Combine(appDataDir, "data");
                string portFile = Path.Combine(dataDir, ".active-port");

                if (!createdNew)
                {
                    if (File.Exists(portFile))
                    {
                        string activePort = File.ReadAllText(portFile, Encoding.UTF8).Trim();
                        if (!string.IsNullOrEmpty(activePort))
                        {
                            OpenAppWindow("http://127.0.0.1:" + activePort, appDataDir);
                            return;
                        }
                    }
                    MessageBox.Show(
                        "Tarify OS ya se encuentra en ejecución en segundo plano. Revise el ícono en la bandeja del sistema (junto al reloj).",
                        "Tarify OS — GAM Sucre",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Information
                    );
                    return;
                }

                RunHost(appDataDir, dataDir, portFile);
            }
        }

        private static void RunHost(string appDataDir, string dataDir, string portFile)
        {
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            string nodeExe = Path.Combine(baseDir, "runtime", "node.exe");
            string serverJs = Path.Combine(baseDir, "app", "server.js");

            if (!File.Exists(nodeExe) || !File.Exists(serverJs))
            {
                MessageBox.Show(
                    "No se encontraron los binarios requeridos (runtime\\node.exe o app\\server.js).\nReinstale Tarify OS.",
                    "Error de Integridad — Tarify OS",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return;
            }

            Directory.CreateDirectory(dataDir);
            string logsDir = Path.Combine(appDataDir, "logs");
            Directory.CreateDirectory(logsDir);
            string logPath = Path.Combine(logsDir, "server.log");
            RotateLogIfLarge(logPath);

            string secret = GetOrCreateSessionSecret(dataDir);
            int port = FindFreePort();
            string url = "http://127.0.0.1:" + port.ToString();

            ProcessStartInfo psi = new ProcessStartInfo();
            psi.FileName = nodeExe;
            psi.Arguments = "\"server.js\"";
            psi.WorkingDirectory = Path.Combine(baseDir, "app");
            psi.UseShellExecute = false;
            psi.CreateNoWindow = true;
            psi.RedirectStandardOutput = true;
            psi.RedirectStandardError = true;
            psi.StandardOutputEncoding = Encoding.UTF8;
            psi.StandardErrorEncoding = Encoding.UTF8;

            psi.EnvironmentVariables["NODE_ENV"] = "production";
            psi.EnvironmentVariables["HOSTNAME"] = "127.0.0.1";
            psi.EnvironmentVariables["PORT"] = port.ToString();
            psi.EnvironmentVariables["TARIFY_OFFLINE_MODE"] = "true";
            psi.EnvironmentVariables["TARIFY_DATA_DIR"] = dataDir;
            psi.EnvironmentVariables["TARIFY_OFFLINE_SECRET"] = secret;

            Process nodeProc = new Process();
            nodeProc.StartInfo = psi;
            object logLock = new object();

            nodeProc.OutputDataReceived += delegate(object sender, DataReceivedEventArgs e)
            {
                if (!string.IsNullOrEmpty(e.Data))
                {
                    WriteLogLine(logPath, logLock, "[OUT] " + e.Data);
                }
            };
            nodeProc.ErrorDataReceived += delegate(object sender, DataReceivedEventArgs e)
            {
                if (!string.IsNullOrEmpty(e.Data))
                {
                    WriteLogLine(logPath, logLock, "[ERR] " + e.Data);
                }
            };

            try
            {
                nodeProc.Start();
                nodeProc.BeginOutputReadLine();
                nodeProc.BeginErrorReadLine();
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "No se pudo iniciar el motor local de Tarify OS:\n" + ex.Message,
                    "Tarify OS — GAM Sucre",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return;
            }

            if (!WaitForServerReady(url + "/api/health", nodeProc, 25000))
            {
                KillProcessTree(nodeProc);
                MessageBox.Show(
                    "El motor local no respondió a tiempo. Revise el registro en:\n" + logPath,
                    "Tarify OS — GAM Sucre",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return;
            }

            File.WriteAllText(portFile, port.ToString(), Encoding.UTF8);

            DateTime browserStart = DateTime.UtcNow;
            Process browserProc = OpenAppWindow(url, appDataDir);

            NotifyIcon tray = new NotifyIcon();
            tray.Text = "Tarify OS v3.3 — GAM Sucre (Puerto " + port + ")";
            try
            {
                tray.Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            }
            catch
            {
                tray.Icon = SystemIcons.Application;
            }

            ContextMenuStrip menu = new ContextMenuStrip();
            menu.Items.Add("Abrir Tarify OS", null, delegate { OpenAppWindow(url, appDataDir); });
            menu.Items.Add("Abrir Carpeta de Datos (GAMS)", null, delegate { Process.Start("explorer.exe", dataDir); });
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("Salir y Detener Servidor", null, delegate { Application.ExitThread(); });
            tray.ContextMenuStrip = menu;
            tray.DoubleClick += delegate { OpenAppWindow(url, appDataDir); };
            tray.Visible = true;

            System.Windows.Forms.Timer watchdog = new System.Windows.Forms.Timer();
            watchdog.Interval = 1200;
            watchdog.Tick += delegate
            {
                if (nodeProc.HasExited)
                {
                    watchdog.Stop();
                    Application.ExitThread();
                    return;
                }
                if (browserProc != null && browserProc.HasExited)
                {
                    // Si Edge/Chrome --app estuvo abierto > 4s y el usuario lo cerró, apagamos limpio el servidor.
                    if ((DateTime.UtcNow - browserStart).TotalSeconds > 4.0)
                    {
                        watchdog.Stop();
                        Application.ExitThread();
                    }
                    else
                    {
                        browserProc = null;
                    }
                }
            };
            watchdog.Start();

            try
            {
                Application.Run();
            }
            finally
            {
                watchdog.Stop();
                tray.Visible = false;
                tray.Dispose();
                try
                {
                    if (File.Exists(portFile)) File.Delete(portFile);
                }
                catch
                {
                    // Ignorar limpieza de archivo de puerto en salida
                }
                KillProcessTree(nodeProc);
            }
        }

        private static Process OpenAppWindow(string url, string appDataDir)
        {
            string browserProfile = Path.Combine(appDataDir, "browser-profile");
            Directory.CreateDirectory(browserProfile);

            string[] edgeCandidates = new string[]
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Microsoft", "Edge", "Application", "msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Microsoft", "Edge", "Application", "msedge.exe"),
            };

            foreach (string edgePath in edgeCandidates)
            {
                if (File.Exists(edgePath))
                {
                    ProcessStartInfo psi = new ProcessStartInfo();
                    psi.FileName = edgePath;
                    psi.Arguments = string.Format(
                        "--app=\"{0}\" --user-data-dir=\"{1}\" --no-first-run --no-default-browser-check",
                        url,
                        browserProfile
                    );
                    return Process.Start(psi);
                }
            }

            string[] chromeCandidates = new string[]
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Google", "Chrome", "Application", "chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Google", "Chrome", "Application", "chrome.exe"),
            };

            foreach (string chromePath in chromeCandidates)
            {
                if (File.Exists(chromePath))
                {
                    ProcessStartInfo psi = new ProcessStartInfo();
                    psi.FileName = chromePath;
                    psi.Arguments = string.Format(
                        "--app=\"{0}\" --user-data-dir=\"{1}\" --no-first-run",
                        url,
                        browserProfile
                    );
                    return Process.Start(psi);
                }
            }

            Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
            return null;
        }

        private static string GetOrCreateSessionSecret(string dataDir)
        {
            string secretPath = Path.Combine(dataDir, ".session-secret");
            if (File.Exists(secretPath))
            {
                string existing = File.ReadAllText(secretPath, Encoding.UTF8).Trim();
                if (existing.Length >= 32) return existing;
            }
            byte[] bytes = new byte[32];
            using (RNGCryptoServiceProvider rng = new RNGCryptoServiceProvider())
            {
                rng.GetBytes(bytes);
            }
            StringBuilder sb = new StringBuilder(64);
            foreach (byte b in bytes)
            {
                sb.Append(b.ToString("x2"));
            }
            string secret = sb.ToString();
            File.WriteAllText(secretPath, secret, Encoding.UTF8);
            return secret;
        }

        private static int FindFreePort()
        {
            TcpListener listener = new TcpListener(IPAddress.Loopback, 0);
            listener.Start();
            int port = ((IPEndPoint)listener.LocalEndpoint).Port;
            listener.Stop();
            return port;
        }

        private static bool WaitForServerReady(string healthUrl, Process nodeProc, int timeoutMs)
        {
            DateTime deadline = DateTime.UtcNow.AddMilliseconds(timeoutMs);
            while (DateTime.UtcNow < deadline)
            {
                if (nodeProc.HasExited) return false;
                try
                {
                    HttpWebRequest req = (HttpWebRequest)WebRequest.Create(healthUrl);
                    req.Timeout = 1000;
                    req.Method = "GET";
                    using (HttpWebResponse res = (HttpWebResponse)req.GetResponse())
                    {
                        if ((int)res.StatusCode == 200) return true;
                    }
                }
                catch
                {
                    // Servidor aún arrancando
                }
                Thread.Sleep(250);
            }
            return false;
        }

        private static void KillProcessTree(Process proc)
        {
            try
            {
                if (proc == null || proc.HasExited) return;
                ProcessStartInfo killer = new ProcessStartInfo();
                killer.FileName = "taskkill.exe";
                killer.Arguments = "/PID " + proc.Id + " /T /F";
                killer.CreateNoWindow = true;
                killer.UseShellExecute = false;
                using (Process k = Process.Start(killer))
                {
                    if (k != null) k.WaitForExit(3000);
                }
            }
            catch
            {
                try { if (!proc.HasExited) proc.Kill(); } catch { }
            }
        }

        private static void RotateLogIfLarge(string logPath)
        {
            try
            {
                if (File.Exists(logPath))
                {
                    FileInfo fi = new FileInfo(logPath);
                    if (fi.Length > 1024 * 1024)
                    {
                        string backup = logPath + ".bak";
                        if (File.Exists(backup)) File.Delete(backup);
                        File.Move(logPath, backup);
                    }
                }
            }
            catch
            {
                // Continuar aunque falle rotación
            }
        }

        private static void WriteLogLine(string logPath, object lockObj, string line)
        {
            try
            {
                lock (lockObj)
                {
                    File.AppendAllText(logPath, DateTime.Now.ToString("s") + " " + line + Environment.NewLine, Encoding.UTF8);
                }
            }
            catch
            {
                // Ignorar fallo puntual de I/O en log
            }
        }
    }
}
