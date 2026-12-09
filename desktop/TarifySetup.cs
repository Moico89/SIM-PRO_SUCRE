using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

namespace TarifySetup
{
    internal sealed class SetupForm : Form
    {
        private TextBox txtPath;
        private CheckBox chkDesktop;
        private CheckBox chkLaunch;
        private ProgressBar progressBar;
        private Label lblStatus;
        private Button btnInstall;
        private Button btnBrowse;
        private Button btnCancel;

        public SetupForm()
        {
            Text = "Instalador — Tarify OS v3.3 (GAM Sucre)";
            ClientSize = new Size(540, 380);
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.FromArgb(248, 250, 252);
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }

            Panel header = new Panel();
            header.Dock = DockStyle.Top;
            header.Height = 86;
            header.BackColor = Color.FromArgb(15, 23, 42);

            Label title = new Label();
            title.Text = "Tarify OS v3.3 — Edición Oficial GAM Sucre";
            title.ForeColor = Color.White;
            title.Font = new Font("Segoe UI", 13F, FontStyle.Bold);
            title.Location = new Point(22, 18);
            title.AutoSize = true;

            Label subtitle = new Label();
            subtitle.Text = "Instalación 100% Autónoma (Sin Internet) · Datos en %APPDATA%\\TarifyOS-GAMS";
            subtitle.ForeColor = Color.FromArgb(148, 163, 184);
            subtitle.Font = new Font("Segoe UI", 8.8F, FontStyle.Regular);
            subtitle.Location = new Point(23, 48);
            subtitle.AutoSize = true;

            header.Controls.Add(title);
            header.Controls.Add(subtitle);
            Controls.Add(header);

            Label lblDir = new Label();
            lblDir.Text = "Carpeta de instalación de la aplicación:";
            lblDir.Font = new Font("Segoe UI", 9F, FontStyle.Bold);
            lblDir.ForeColor = Color.FromArgb(30, 41, 59);
            lblDir.Location = new Point(24, 108);
            lblDir.AutoSize = true;
            Controls.Add(lblDir);

            txtPath = new TextBox();
            txtPath.Text = SetupEngine.GetDefaultInstallDir();
            txtPath.Font = new Font("Segoe UI", 9F);
            txtPath.Location = new Point(24, 132);
            txtPath.Size = new Size(396, 26);
            Controls.Add(txtPath);

            btnBrowse = new Button();
            btnBrowse.Text = "Examinar...";
            btnBrowse.Font = new Font("Segoe UI", 8.5F);
            btnBrowse.Location = new Point(428, 131);
            btnBrowse.Size = new Size(88, 27);
            btnBrowse.Click += delegate
            {
                using (FolderBrowserDialog fbd = new FolderBrowserDialog())
                {
                    fbd.SelectedPath = txtPath.Text;
                    if (fbd.ShowDialog() == DialogResult.OK)
                    {
                        txtPath.Text = fbd.SelectedPath;
                    }
                }
            };
            Controls.Add(btnBrowse);

            Label lblNote = new Label();
            lblNote.Text = "Nota: Su base de datos operativa, escenarios y bitácora SHA-256 se conservan en %APPDATA%\\TarifyOS-GAMS\\data incluso si actualiza o reinstala.";
            lblNote.Font = new Font("Segoe UI", 8.2F);
            lblNote.ForeColor = Color.FromArgb(71, 85, 105);
            lblNote.Location = new Point(24, 168);
            lblNote.Size = new Size(492, 34);
            Controls.Add(lblNote);

            chkDesktop = new CheckBox();
            chkDesktop.Text = "Crear acceso directo en el Escritorio (Tarify OS - GAM Sucre)";
            chkDesktop.Font = new Font("Segoe UI", 9F);
            chkDesktop.Checked = true;
            chkDesktop.Location = new Point(24, 212);
            chkDesktop.AutoSize = true;
            Controls.Add(chkDesktop);

            chkLaunch = new CheckBox();
            chkLaunch.Text = "Ejecutar Tarify OS inmediatamente al finalizar";
            chkLaunch.Font = new Font("Segoe UI", 9F);
            chkLaunch.Checked = true;
            chkLaunch.Location = new Point(24, 240);
            chkLaunch.AutoSize = true;
            Controls.Add(chkLaunch);

            progressBar = new ProgressBar();
            progressBar.Location = new Point(24, 278);
            progressBar.Size = new Size(492, 20);
            progressBar.Minimum = 0;
            progressBar.Maximum = 100;
            Controls.Add(progressBar);

            lblStatus = new Label();
            lblStatus.Text = "Listo para instalar en su equipo Windows.";
            lblStatus.Font = new Font("Segoe UI", 8.5F);
            lblStatus.ForeColor = Color.FromArgb(51, 65, 85);
            lblStatus.Location = new Point(24, 304);
            lblStatus.Size = new Size(492, 20);
            Controls.Add(lblStatus);

            btnInstall = new Button();
            btnInstall.Text = "Instalar Tarify OS";
            btnInstall.BackColor = Color.FromArgb(29, 78, 216);
            btnInstall.ForeColor = Color.White;
            btnInstall.FlatStyle = FlatStyle.Flat;
            btnInstall.Font = new Font("Segoe UI", 9.5F, FontStyle.Bold);
            btnInstall.Location = new Point(296, 334);
            btnInstall.Size = new Size(134, 32);
            btnInstall.Click += OnInstallClick;
            Controls.Add(btnInstall);

            btnCancel = new Button();
            btnCancel.Text = "Cancelar";
            btnCancel.Font = new Font("Segoe UI", 9F);
            btnCancel.Location = new Point(438, 334);
            btnCancel.Size = new Size(78, 32);
            btnCancel.Click += delegate { Close(); };
            Controls.Add(btnCancel);
        }

        private void OnInstallClick(object sender, EventArgs e)
        {
            string targetDir = txtPath.Text.Trim();
            if (string.IsNullOrEmpty(targetDir))
            {
                MessageBox.Show("Seleccione una carpeta válida.", "Tarify OS", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return;
            }

            btnInstall.Enabled = false;
            btnBrowse.Enabled = false;
            btnCancel.Enabled = false;
            txtPath.Enabled = false;
            chkDesktop.Enabled = false;
            chkLaunch.Enabled = false;

            bool createDesktop = chkDesktop.Checked;
            bool launchAfter = chkLaunch.Checked;

            Thread worker = new Thread(delegate()
            {
                try
                {
                    SetupEngine.Install(
                        targetDir,
                        createDesktop,
                        delegate(int pct, string msg)
                        {
                            BeginInvoke(new Action(delegate()
                            {
                                progressBar.Value = Math.Max(0, Math.Min(100, pct));
                                lblStatus.Text = msg;
                            }));
                        }
                    );

                    BeginInvoke(new Action(delegate()
                    {
                        progressBar.Value = 100;
                        lblStatus.Text = "Instalación completada exitosamente.";
                        if (launchAfter)
                        {
                            string exePath = Path.Combine(targetDir, "TarifyOS-GAMS.exe");
                            if (File.Exists(exePath))
                            {
                                Process.Start(exePath);
                            }
                        }
                        else
                        {
                            MessageBox.Show(
                                "Tarify OS v3.3 se instaló correctamente en:\n" + targetDir,
                                "Instalación Exitosa — GAM Sucre",
                                MessageBoxButtons.OK,
                                MessageBoxIcon.Information
                            );
                        }
                        Close();
                    }));
                }
                catch (Exception ex)
                {
                    BeginInvoke(new Action(delegate()
                    {
                        MessageBox.Show(
                            "Error durante la instalación:\n" + ex.Message,
                            "Error de Instalación — Tarify OS",
                            MessageBoxButtons.OK,
                            MessageBoxIcon.Error
                        );
                        btnInstall.Enabled = true;
                        btnBrowse.Enabled = true;
                        btnCancel.Enabled = true;
                        txtPath.Enabled = true;
                        chkDesktop.Enabled = true;
                        chkLaunch.Enabled = true;
                    }));
                }
            });
            worker.IsBackground = true;
            worker.Start();
        }
    }

    internal static class SetupEngine
    {
        public delegate void ProgressCallback(int percent, string message);

        public static string GetDefaultInstallDir()
        {
            return Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "TarifyOS-GAMS"
            );
        }

        [STAThread]
        private static int Main(string[] args)
        {
            foreach (string arg in args)
            {
                if (string.Equals(arg, "/S", StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(arg, "-s", StringComparison.OrdinalIgnoreCase))
                {
                    try
                    {
                        Install(GetDefaultInstallDir(), true, null);
                        return 0;
                    }
                    catch (Exception ex)
                    {
                        Console.Error.WriteLine("Error en instalacion silenciosa: " + ex.Message);
                        return 1;
                    }
                }
            }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new SetupForm());
            return 0;
        }

        public static void Install(string targetDir, bool createDesktopShortcut, ProgressCallback onProgress)
        {
            if (onProgress != null) onProgress(5, "Cerrando instancias previas de Tarify OS...");
            StopRunningInstances();

            try
            {
                Directory.CreateDirectory(targetDir);
            }
            catch (UnauthorizedAccessException uaEx)
            {
                throw new UnauthorizedAccessException(
                    "Acceso denegado al crear '" + targetDir + "'. " +
                    "Esto ocurre si Windows Defender/Antivirus bloquea escritura en AppData o falta permiso. " +
                    "Pruebe elegir otra carpeta con 'Examinar...' (ej. C:\\TarifyOS-GAMS) o ejecutar como Administrador.",
                    uaEx
                );
            }

            using (Stream resStream = Assembly.GetExecutingAssembly().GetManifestResourceStream("TarifyPayload.zip"))
            {
                if (resStream == null)
                {
                    throw new InvalidOperationException("El paquete interno TarifyPayload.zip no está presente en el instalador.");
                }

                using (ZipArchive archive = new ZipArchive(resStream, ZipArchiveMode.Read))
                {
                    int total = Math.Max(1, archive.Entries.Count);
                    int count = 0;

                    foreach (ZipArchiveEntry entry in archive.Entries)
                    {
                        count++;
                        string rel = entry.FullName.Replace('/', Path.DirectorySeparatorChar);
                        string destPath = Path.GetFullPath(Path.Combine(targetDir, rel));
                        string fullRoot = Path.GetFullPath(targetDir);
                        if (!destPath.StartsWith(fullRoot, StringComparison.OrdinalIgnoreCase))
                        {
                            continue;
                        }

                        if (string.IsNullOrEmpty(entry.Name))
                        {
                            Directory.CreateDirectory(destPath);
                        }
                        else
                        {
                            Directory.CreateDirectory(Path.GetDirectoryName(destPath));
                            entry.ExtractToFile(destPath, true);
                        }

                        if (onProgress != null && (count % 12 == 0 || count == total))
                        {
                            int pct = 10 + (int)(80.0 * count / total);
                            onProgress(pct, string.Format("Extrayendo componentes ({0}/{1})...", count, total));
                        }
                    }
                }
            }

            if (onProgress != null) onProgress(94, "Creando accesos directos y registro de Windows...");

            string exePath = Path.Combine(targetDir, "TarifyOS-GAMS.exe");
            string startMenuDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.Programs),
                "Tarify OS — GAM Sucre"
            );
            Directory.CreateDirectory(startMenuDir);
            CreateShortcut(Path.Combine(startMenuDir, "Tarify OS - GAM Sucre.lnk"), exePath, targetDir);

            if (createDesktopShortcut)
            {
                string desktopDir = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
                CreateShortcut(Path.Combine(desktopDir, "Tarify OS - GAM Sucre.lnk"), exePath, targetDir);
            }

            WriteUninstallerAndRegistry(targetDir, exePath, startMenuDir);
        }

        private static void StopRunningInstances()
        {
            string[] names = new string[] { "TarifyOS-GAMS" };
            foreach (string procName in names)
            {
                foreach (Process p in Process.GetProcessesByName(procName))
                {
                    try { p.Kill(); p.WaitForExit(2000); } catch { }
                }
            }
        }

        private static void CreateShortcut(string lnkPath, string targetExe, string workDir)
        {
            Type shellType = Type.GetTypeFromProgID("WScript.Shell");
            if (shellType == null) return;
            object shell = Activator.CreateInstance(shellType);
            try
            {
                object shortcut = shellType.InvokeMember(
                    "CreateShortcut",
                    BindingFlags.InvokeMethod,
                    null,
                    shell,
                    new object[] { lnkPath }
                );
                Type scType = shortcut.GetType();
                scType.InvokeMember("TargetPath", BindingFlags.SetProperty, null, shortcut, new object[] { targetExe });
                scType.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, shortcut, new object[] { workDir });
                scType.InvokeMember("IconLocation", BindingFlags.SetProperty, null, shortcut, new object[] { targetExe + ",0" });
                scType.InvokeMember("Description", BindingFlags.SetProperty, null, shortcut, new object[] { "Plataforma de Gobernanza Tarifaria Tarify OS v3.3 — GAM Sucre" });
                scType.InvokeMember("Save", BindingFlags.InvokeMethod, null, shortcut, null);
            }
            finally
            {
                System.Runtime.InteropServices.Marshal.ReleaseComObject(shell);
            }
        }

        private static void WriteUninstallerAndRegistry(string targetDir, string exePath, string startMenuDir)
        {
            string uninstallBat = Path.Combine(targetDir, "Uninstall-TarifyOS.cmd");
            string desktopLnk = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),
                "Tarify OS - GAM Sucre.lnk"
            );

            StringBuilder sb = new StringBuilder();
            sb.AppendLine("@echo off");
            sb.AppendLine("taskkill /IM TarifyOS-GAMS.exe /F >nul 2>&1");
            sb.AppendLine("reg delete \"HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\TarifyOS-GAMS\" /f >nul 2>&1");
            sb.AppendLine("if exist \"" + desktopLnk + "\" del /f /q \"" + desktopLnk + "\"");
            sb.AppendLine("if exist \"" + startMenuDir + "\" rmdir /s /q \"" + startMenuDir + "\"");
            sb.AppendLine("echo Tarify OS ha sido desinstalado. Sus datos locales permanecen seguros en %APPDATA%\\TarifyOS-GAMS\\data.");
            sb.AppendLine("start \"\" /b cmd /c \"timeout /t 2 >nul & rmdir /s /q \\\"" + targetDir + "\\\"\"");
            File.WriteAllText(uninstallBat, sb.ToString(), Encoding.Default);

            using (RegistryKey key = Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\TarifyOS-GAMS"))
            {
                if (key != null)
                {
                    key.SetValue("DisplayName", "Tarify OS v3.3 — GAM Sucre");
                    key.SetValue("DisplayVersion", "3.3.0");
                    key.SetValue("Publisher", "Ecotraffic Consultoría / GAM Sucre");
                    key.SetValue("InstallLocation", targetDir);
                    key.SetValue("DisplayIcon", exePath);
                    key.SetValue("UninstallString", "\"" + uninstallBat + "\"");
                    key.SetValue("NoModify", 1, RegistryValueKind.DWord);
                    key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
                }
            }
        }
    }
}
